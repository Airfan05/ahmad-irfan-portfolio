using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace PortfolioApp;

internal sealed class MainForm : Form
{
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(7, 8, 10) };
    private readonly string _siteDir;
    private FormWindowState _stateBeforeFull;

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);

    public MainForm()
    {
        Text = "Ahmad Irfan · Portfolio";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(7, 8, 10);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(390, 640);
        ClientSize = new Size(1280, 860);
        KeyPreview = true;
        Controls.Add(_web);
        _siteDir = ExtractSite();
    }

    // The site travels inside the exe and is unpacked into a content-addressed folder on first run.
    private static string ExtractSite()
    {
        var assembly = Assembly.GetExecutingAssembly();
        var names = assembly.GetManifestResourceNames()
            .Where(n => n.Replace('\\', '/').StartsWith("www/", StringComparison.OrdinalIgnoreCase))
            .OrderBy(n => n, StringComparer.Ordinal)
            .ToList();
        var files = new List<(string Name, byte[] Bytes)>();
        foreach (var name in names)
        {
            using var stream = assembly.GetManifestResourceStream(name)!;
            using var buffer = new MemoryStream();
            stream.CopyTo(buffer);
            files.Add((name, buffer.ToArray()));
        }
        using var sha = SHA256.Create();
        foreach (var file in files)
        {
            sha.TransformBlock(file.Bytes, 0, file.Bytes.Length, null, 0);
        }
        sha.TransformFinalBlock(Array.Empty<byte>(), 0, 0);
        var hash = Convert.ToHexString(sha.Hash!).Substring(0, 12).ToLowerInvariant();
        var root = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "AhmadIrfanPortfolio",
            "site-" + hash);
        if (!File.Exists(Path.Combine(root, "index.html")))
        {
            foreach (var (name, bytes) in files)
            {
                var relative = name.Replace('\\', '/');
                var slash = relative.IndexOf('/');
                relative = slash >= 0 ? relative[(slash + 1)..] : relative;
                var destination = Path.Combine(root, relative.Replace('/', Path.DirectorySeparatorChar));
                Directory.CreateDirectory(Path.GetDirectoryName(destination)!);
                File.WriteAllBytes(destination, bytes);
            }
        }
        return root;
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        int dark = 1;
        DwmSetWindowAttribute(Handle, 20, ref dark, sizeof(int));
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            var userData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "AhmadIrfanPortfolio",
                "WebView2");
            Directory.CreateDirectory(userData);
            var options = new CoreWebView2EnvironmentOptions();
            var debugPort = Environment.GetEnvironmentVariable("PORTFOLIO_DEBUG_PORT");
            if (!string.IsNullOrEmpty(debugPort))
            {
                options.AdditionalBrowserArguments = "--remote-debugging-port=" + debugPort;
            }
            var environment = await CoreWebView2Environment.CreateAsync(null, userData, options);
            await _web.EnsureCoreWebView2Async(environment);
            var core = _web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("portfolio.local", _siteDir, CoreWebView2HostResourceAccessKind.Allow);
            core.Settings.IsStatusBarEnabled = false;
            core.NewWindowRequested += (_, args) =>
            {
                args.Handled = true;
                OpenExternal(args.Uri);
            };
            core.NavigationStarting += (_, args) =>
            {
                if (args.Uri.StartsWith("https://portfolio.local/", StringComparison.OrdinalIgnoreCase)) return;
                args.Cancel = true;
                OpenExternal(args.Uri);
            };
            core.DocumentTitleChanged += (_, _) => Text = core.DocumentTitle;
            core.Navigate("https://portfolio.local/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                this,
                "The portfolio could not start.\n\n" + ex.Message + "\n\nInstall the Microsoft Edge WebView2 Runtime and try again.",
                "Ahmad Irfan · Portfolio",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            Close();
        }
    }

    private static void OpenExternal(string uri)
    {
        if (uri.StartsWith("https://portfolio.local/", StringComparison.OrdinalIgnoreCase)) return;
        if (Uri.TryCreate(uri, UriKind.Absolute, out var parsed) &&
            parsed.Scheme is "http" or "https" or "mailto")
        {
            try
            {
                Process.Start(new ProcessStartInfo(parsed.AbsoluteUri) { UseShellExecute = true });
            }
            catch
            {
                // No handler for this link type; keep the app open.
            }
        }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (keyData == Keys.F5 && _web.CoreWebView2 != null)
        {
            _web.CoreWebView2.Reload();
            return true;
        }
        if (keyData == Keys.F11)
        {
            if (FormBorderStyle == FormBorderStyle.None)
            {
                FormBorderStyle = FormBorderStyle.Sizable;
                WindowState = _stateBeforeFull == FormWindowState.Minimized ? FormWindowState.Normal : _stateBeforeFull;
            }
            else
            {
                _stateBeforeFull = WindowState;
                FormBorderStyle = FormBorderStyle.None;
                WindowState = FormWindowState.Maximized;
            }
            return true;
        }
        return base.ProcessCmdKey(ref msg, keyData);
    }
}

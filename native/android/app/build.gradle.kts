plugins {
    id("com.android.application")
}

android {
    namespace = "my.ahmadirfan.portfolio"
    compileSdk = 37

    defaultConfig {
        applicationId = "my.ahmadirfan.portfolio"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "2.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
}

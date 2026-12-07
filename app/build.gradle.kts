plugins {
    id("com.android.application")
}

android {
    namespace = "app.myslide"
    compileSdk = 34

    defaultConfig {
        applicationId = "app.myslide"
        minSdk = 26
        targetSdk = 34
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "2").toInt() + 1
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // Kunci tetap supaya versi baru bisa dipasang menimpa versi lama.
    signingConfigs {
        create("tetap") {
            storeFile = file("kunci.jks")
            storePassword = "699d3fa12380daf7"
            keyAlias = "kunci"
            keyPassword = "699d3fa12380daf7"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("tetap")
        }
        debug {
            signingConfig = signingConfigs.getByName("tetap")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

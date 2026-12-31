plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.douban.aianalyzer"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.douban.aianalyzer"
        minSdk = 24
        targetSdk = 35
        versionCode = 198
        versionName = "0.1-beta"
    }

    buildFeatures {
        buildConfig = true
    }

    flavorDimensions += "edition"
    productFlavors {
        create("full") {
            dimension = "edition"
            applicationId = "com.douban.aianalyzer"
            buildConfigField("boolean", "ENABLE_AI", "true")
        }
        create("reader") {
            dimension = "edition"
            applicationId = "com.douban.reader"
            buildConfigField("boolean", "ENABLE_AI", "false")
        }
    }

    signingConfigs {
        getByName("debug") {
            storeFile = file("debug-signing.p12")
            storePassword = "android"
            keyAlias = "doubanai"
            keyPassword = "android"
            storeType = "PKCS12"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("debug")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    testOptions {
        unitTests.isIncludeAndroidResources = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")

    // 原生测试只在 JVM 上跑（Robolectric 提供 Android 框架），不会打进 APK
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
}

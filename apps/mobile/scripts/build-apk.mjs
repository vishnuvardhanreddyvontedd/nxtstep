import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(mobileDir, "../..");
const androidDir = path.join(mobileDir, "android");
const isWin = process.platform === "win32";

function loadRootEnv() {
  const envPath = path.join(repoRoot, ".env");
  const parsed = {};
  if (!fs.existsSync(envPath)) return parsed;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    parsed[key] = val;
  }
  return parsed;
}

function resolveAndroidSdk() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  const candidates = isWin
    ? [path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk")]
    : [
        path.join(process.env.HOME || "", "Library", "Android", "sdk"),
        path.join(process.env.HOME || "", "Android", "Sdk"),
      ];
  return candidates.find((p) => p && fs.existsSync(p)) || "";
}

function resolveJavaHome() {
  if (process.env.JAVA_HOME && fs.existsSync(process.env.JAVA_HOME)) {
    return process.env.JAVA_HOME;
  }
  const candidates = isWin
    ? [
        "C:\\Program Files\\Android\\Android Studio\\jbr",
        "C:\\Program Files\\Java\\jdk-21",
        "C:\\Program Files\\Java\\jdk-17",
      ]
    : ["/Applications/Android Studio.app/Contents/jbr/Contents/Home"];
  return candidates.find((p) => fs.existsSync(p)) || "";
}

function ensureShortWindowsCxxPaths() {
  if (!isWin) return;
  const appBuildGradle = path.join(androidDir, "app", "build.gradle");
  if (!fs.existsSync(appBuildGradle)) return;

  let content = fs.readFileSync(appBuildGradle, "utf8");
  const shortCxxDir = path.join(os.tmpdir(), "nxt-cxx").replace(/\\/g, "/");
  let changed = false;

  if (!content.includes("CMAKE_OBJECT_PATH_MAX=96")) {
    if (content.includes("CMAKE_OBJECT_PATH_MAX")) {
      content = content.replace(/CMAKE_OBJECT_PATH_MAX=\d+/g, "CMAKE_OBJECT_PATH_MAX=96");
    } else {
      content = content.replace(
        /defaultConfig\s*\{/,
        `defaultConfig {\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=96"\n            }\n        }`,
      );
    }
    changed = true;
  }

  if (!content.includes("buildStagingDirectory")) {
    content = content.replace(
      /android\s*\{/,
      `android {\n    externalNativeBuild {\n        cmake {\n            buildStagingDirectory = file("${shortCxxDir}")\n        }\n    }`,
    );
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(appBuildGradle, content, "utf8");
    const cxxCache = path.join(os.tmpdir(), "nxt-cxx");
    if (fs.existsSync(cxxCache)) {
      fs.rmSync(cxxCache, { recursive: true, force: true });
    }
  }
}

function runStep(command, args, cwd, env) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: "inherit",
    shell: isWin,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const fileEnv = loadRootEnv();
const sdkPath = resolveAndroidSdk();
if (!sdkPath) {
  console.error("Android SDK not found. Install Android Studio or set ANDROID_HOME.");
  process.exit(1);
}

const javaHome = resolveJavaHome();
const env = {
  ...process.env,
  EXPO_PUBLIC_SUPABASE_URL:
    process.env.EXPO_PUBLIC_SUPABASE_URL || fileEnv.EXPO_PUBLIC_SUPABASE_URL || "",
  EXPO_PUBLIC_SUPABASE_ANON_KEY:
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || fileEnv.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL || "https://nxtstep-web.vercel.app",
  ANDROID_HOME: sdkPath,
  ANDROID_SDK_ROOT: sdkPath,
  GRADLE_OPTS: `${process.env.GRADLE_OPTS || ""} -Djava.net.preferIPv4Stack=true`.trim(),
  JAVA_TOOL_OPTIONS:
    `${process.env.JAVA_TOOL_OPTIONS || ""} -Djava.net.preferIPv4Stack=true`.trim(),
  ...(javaHome ? { JAVA_HOME: javaHome } : {}),
};

if (!env.EXPO_PUBLIC_SUPABASE_URL || !env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
  console.error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in env or .env.",
  );
  process.exit(1);
}

console.log(`Building NxtStep Android APK against ${env.EXPO_PUBLIC_API_URL}...`);

if (!fs.existsSync(androidDir) || process.argv.includes("--clean")) {
  const prebuildArgs = ["expo", "prebuild", "--platform", "android", "--no-install"];
  if (process.argv.includes("--clean")) prebuildArgs.push("--clean");
  runStep("npx", prebuildArgs, mobileDir, env);
}

const escapedSdk = sdkPath.replace(/\\/g, "\\\\");
fs.writeFileSync(path.join(androidDir, "local.properties"), `sdk.dir=${escapedSdk}\n`, "utf8");

const wrapperPropsPath = path.join(androidDir, "gradle", "wrapper", "gradle-wrapper.properties");
if (fs.existsSync(wrapperPropsPath)) {
  const wrapperProps = fs.readFileSync(wrapperPropsPath, "utf8");
  const updatedProps = wrapperProps.replace(/networkTimeout=\d+/, "networkTimeout=60000");
  if (updatedProps !== wrapperProps) {
    fs.writeFileSync(wrapperPropsPath, updatedProps, "utf8");
  }
}

ensureShortWindowsCxxPaths();

const abis = process.argv.includes("--universal") ? "arm64-v8a,armeabi-v7a" : "arm64-v8a";
const gradleCmd = isWin ? ".\\gradlew.bat" : "./gradlew";
runStep(
  gradleCmd,
  ["assembleRelease", `--no-daemon`, `-PreactNativeArchitectures=${abis}`],
  androidDir,
  env,
);

const builtApk = path.join(
  androidDir,
  "app",
  "build",
  "outputs",
  "apk",
  "release",
  "app-release.apk",
);
if (!fs.existsSync(builtApk)) {
  console.error(`Expected APK not found at ${builtApk}`);
  process.exit(1);
}

const outApk = path.join(mobileDir, "nxtstep-release.apk");
fs.copyFileSync(builtApk, outApk);
console.log(`\nDone! APK ready at: ${outApk}`);

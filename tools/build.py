#!/usr/bin/env python3
"""Build the Java-only Android APK with JDK + Android SDK, without a network step."""

import argparse
import hashlib
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]
MAIN = ROOT / "app" / "src" / "main"
PACKAGE = "com.cuoyobe.fanfan"
MIN_SDK, TARGET_SDK = "26", "35"
BUILD_TOOLS = "35.0.0"
ALIAS = "fanfan"
EXE = ".exe" if os.name == "nt" else ""


def run(*cmd):
    subprocess.run([str(arg) for arg in cmd], check=True, cwd=ROOT)


def jdk_tool(name):
    home = os.environ.get("JAVA_HOME")
    if home:
        return Path(home) / "bin" / (name + EXE)
    local = ROOT.parent / "jdk" / "bin" / (name + EXE)
    return local if local.is_file() else shutil.which(name) or name


def version():
    properties = {}
    for line in (ROOT / "version.properties").read_text(encoding="utf-8-sig").splitlines():
        if line.strip() and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            properties[key.strip()] = value.strip()
    name, code = properties["versionName"], properties["versionCode"]
    if not re.fullmatch(r"[0-9]{1,8}\.[0-9]{1,8}\.[0-9]{1,8}", name):
        raise SystemExit("Use a release versionName like 1.0.1")
    if not re.fullmatch(r"[1-9][0-9]*", code) or int(code) > 2100000000:
        raise SystemExit("versionCode must be in 1..2100000000")
    return name, code


def init_key(key, password):
    """Only an explicit command may create a new signing identity."""
    key.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    if key.exists() or password.exists():
        raise SystemExit("Signing files already exist. Refusing to replace them.")
    fd = os.open(password, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="ascii") as f:
        f.write(secrets.token_urlsafe(32) + "\n")
    run(jdk_tool("keytool"), "-genkeypair", "-alias", ALIAS, "-keystore", key,
        "-storetype", "PKCS12", "-storepass:file", password, "-keypass:file", password,
        "-keyalg", "RSA", "-keysize", "3072", "-sigalg", "SHA256withRSA",
        "-validity", "12000", "-dname", "CN=FanFan Android")
    print("Keep a private backup of the signing directory. Do not commit it.")


def package(tmp, sdk, name, code, key, password):
    tools = sdk / "build-tools" / BUILD_TOOLS
    aapt = tools / ("aapt2" + EXE)
    align = tools / ("zipalign" + EXE)
    java = jdk_tool("java")
    android = sdk / "platforms" / f"android-{TARGET_SDK}" / "android.jar"
    signer = [java, "-jar", tools / "lib" / "apksigner.jar"]
    dexer = [java, "-cp", tools / "lib" / "d8.jar", "com.android.tools.r8.D8"]
    lambdas = tools / "core-lambda-stubs.jar"
    for file in (aapt, align, android, signer[2], dexer[2], lambdas):
        if not file.is_file():
            raise SystemExit(f"Missing {file}. Check ANDROID_HOME and BUILD.md.")
    generated, classes, dex = tmp / "generated", tmp / "classes", tmp / "dex"
    for directory in (generated, classes, dex):
        directory.mkdir()
    resources, unsigned = tmp / "resources.zip", tmp / "unsigned.apk"
    jar, aligned, signed = tmp / "classes.jar", tmp / "aligned.apk", tmp / "signed.apk"

    run(aapt, "compile", "--dir", MAIN / "res", "-o", resources)
    run(aapt, "link", "-o", unsigned, "-I", android, "--manifest", MAIN / "AndroidManifest.xml",
        "--min-sdk-version", MIN_SDK, "--target-sdk-version", TARGET_SDK,
        "--version-name", name, "--version-code", code, "--java", generated,
        "-A", MAIN / "assets", resources)
    sources = sorted((MAIN / "java").rglob("*.java")) + sorted(generated.rglob("*.java"))
    run(jdk_tool("javac"), "-encoding", "UTF-8", "-source", "8", "-target", "8",
        "-Xlint:-options", "-bootclasspath", f"{android}{os.pathsep}{lambdas}",
        "-proc:none", "-d", classes, *sources)
    with zipfile.ZipFile(jar, "w") as out:
        for path in sorted(classes.rglob("*.class")):
            out.write(path, path.relative_to(classes).as_posix())
    run(*dexer, "--release", "--min-api", MIN_SDK, "--lib", android, "--output", dex, jar)
    with zipfile.ZipFile(unsigned, "a") as apk:
        for path in sorted(dex.glob("classes*.dex")):
            apk.writestr(zipfile.ZipInfo(path.name), path.read_bytes())

    run(align, "-f", "4", unsigned, aligned)
    run(*signer, "sign", "--ks", key, "--ks-key-alias", ALIAS, "--ks-pass", f"file:{password}",
        "--v4-signing-enabled", "false", "--out", signed, aligned)
    run(align, "-c", "4", signed)
    run(*signer, "verify", "--verbose", "--print-certs", signed)
    if signed.stat().st_size > 100 * 1024 * 1024:
        raise SystemExit("APK exceeds the 100 MiB limit in the in-app updater")
    badging = subprocess.check_output([aapt, "dump", "badging", signed]).decode("utf-8", "replace")
    expected = [f"package: name='{PACKAGE}'", f"versionCode='{code}'", f"versionName='{name}'",
                f"minSdkVersion:'{MIN_SDK}'", f"targetSdkVersion:'{TARGET_SDK}'", "launchable-activity:"]
    for item in expected:
        if item not in badging:
            raise SystemExit(f"Unexpected APK manifest. Missing {item}")
    with zipfile.ZipFile(signed) as apk:
        for entry in ("classes.dex", "resources.arsc", "assets/index.html", "AndroidManifest.xml"):
            if not apk.getinfo(entry).file_size:
                raise SystemExit(f"Empty APK entry {entry}")
        if apk.testzip() is not None:
            raise SystemExit("APK integrity check failed")
    return signed


def main():
    from pack import pack
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--signing-dir", required=True, type=Path,
                        help="Private directory outside the repository")
    parser.add_argument("--init-key", action="store_true", help="Generate a new key and exit")
    args = parser.parse_args()
    directory = args.signing_dir.resolve()
    if directory == ROOT or ROOT in directory.parents:
        raise SystemExit("Keep signing keys outside the project directory.")
    key, password = directory / "fanfan.p12", directory / "fanfan.pass"
    if args.init_key:
        init_key(key, password)
        return
    if not key.is_file() or not password.is_file():
        raise SystemExit("Signing files missing. Restore the original key or see BUILD.md.")
    pack()
    sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
               or ROOT.parent / "sdk").resolve()
    output = ROOT / "build"
    output.mkdir(exist_ok=True)
    name, code = version()
    apk = output / f"fanfan-{name}.apk"
    with tempfile.TemporaryDirectory(dir=output) as build:
        signed = package(Path(build), sdk, name, code, key, password)
        with signed.open("rb") as src:
            digest = hashlib.file_digest(src, "sha256").hexdigest()
        checksum = Path(build) / "digest.txt"
        checksum.write_bytes(f"{digest}  {apk.name}\n".encode("ascii"))
        signed.replace(apk)
        checksum.replace(apk.with_suffix(".apk.sha256"))
    print(f"{apk}\nSHA-256 {digest}")


if __name__ == "__main__":
    main()

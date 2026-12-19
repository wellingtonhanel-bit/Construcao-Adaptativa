from pathlib import Path
import subprocess, zipfile, shutil, os, tempfile, sys, hashlib
root = Path(__file__).resolve().parent
os.chdir(root)
sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or (Path.home() / "AppData/Local/Android/Sdk"))
win = os.name == "nt"
java = Path(os.environ.get("JAVA_HOME") or (r"C:\Program Files\Android\Android Studio\jbr" if win else "/usr"))
if (java / "bin").is_dir():
    os.environ["JAVA_HOME"] = str(java)
    os.environ["PATH"] = str(java / "bin") + os.pathsep + os.environ["PATH"]
def run(*cmd):
    subprocess.run([str(x) for x in cmd],check=True)
def version(p):
    return tuple(int(v) for v in p.name.split("."))
def compile_game():
    platforms = [p for p in (sdk / "platforms").glob("android-*") if p.name[8:].isdigit() and int(p.name[8:])>=35 and (p/"android.jar").is_file()]
    versions = [p for p in (sdk/"build-tools").glob("*") if p.name.replace(".","").isdigit() and version(p)>=(35,0,0)]
    if not platforms or not versions or not shutil.which("javac"):
        sys.exit("Instale JDK 17, SDK Platform 35 e Build Tools 35.0.0 ou superior. Confira ANDROID_HOME e JAVA_HOME.")
    jar = min(platforms,key=lambda p:int(p.name[8:])) / "android.jar"
    tools = max(versions,key=version)
    def bt(name):
        return tools / (name + ((".bat" if name in ("d8","apksigner") else ".exe") if win else ""))
    with tempfile.TemporaryDirectory(dir=root) as folder:
        work=Path(folder)
        classes=work/"classes"
        classes.mkdir()
        unsigned=work/"base.apk"
        aligned=work/"aligned.apk"
        signed=work/"signed.apk"
        run(bt("aapt2"),"compile","--dir","res","-o",work/"res.zip")
        run(bt("aapt2"),"link",work/"res.zip","-I",jar,"--manifest","AndroidManifest.xml","-A","assets","-o",unsigned)
        run("javac","-encoding","UTF-8","-source","8","-target","8","-classpath",jar,"-d",classes,"Vertice.java")
        run(bt("d8"),"--lib",jar,"--min-api","26","--output",work,*classes.rglob("*.class"))
        with zipfile.ZipFile(unsigned,"a") as apk:
            apk.write(work/"classes.dex","classes.dex",compress_type=zipfile.ZIP_DEFLATED)
        run(bt("zipalign"),"-f","4",unsigned,aligned)
        key=Path.home()/".android"/"vertice-debug.jks"
        key.parent.mkdir(parents=True,exist_ok=True)
        if not key.exists():
            run("keytool","-genkeypair","-keystore",key,"-alias","treino","-storepass","android","-keypass","android","-keyalg","RSA","-keysize","2048","-validity","3650","-dname","CN=Vertice Debug")
        run(bt("apksigner"),"sign","--ks",key,"--ks-key-alias","treino","--ks-pass","pass:android","--key-pass","pass:android","--out",signed,aligned)
        run(bt("apksigner"),"verify","--verbose",signed)
        run(bt("zipalign"),"-c","4",signed)
        with zipfile.ZipFile(signed) as apk:
            required={"AndroidManifest.xml","classes.dex","assets/index.html","assets/arena.js","assets/simulation.js","assets/play.js","assets/style.css"}
            if apk.testzip() is not None or required.difference(apk.namelist()):
                raise ValueError("APK incompleto")
        out=root/"Vertice.apk"
        shutil.copyfile(signed,out)
        print(out,hashlib.sha256(out.read_bytes()).hexdigest())
if "--preview" in sys.argv:
    print((root/"assets/index.html").as_uri())
else:
    compile_game()

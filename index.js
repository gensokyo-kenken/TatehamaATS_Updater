const { spawn } = require("child_process");
const fs = require("fs").promises;
const JSZip = require("jszip");
const path = require("path");
const ATS_REPO_OWNER = "daidoji-traincrew-office";
const ATS_REPO_NAME = "TatehamaATS_v1";

// 実行ファイルの場所を基準にパスを解決
const baseDir = process.cwd();
const versionFilePath = path.join(baseDir, "current_version.txt");
const exePath = path.join(baseDir, "TatehamaATS_v1.exe");
const configFilePath = path.join(baseDir, "ats_auto_updater_config.json");

//アップデート確認
(async ()=>{
  // 設定ファイルを外部ファイルとして読み込む
  const config = JSON.parse(await fs.readFile(configFilePath, "utf-8"));

  console.log("アップデートを確認しています...");
  const request = await fetch(`https://api.github.com/repos/${ATS_REPO_OWNER}/${ATS_REPO_NAME}/releases/latest`);
  const release = await request.json();
  
  let currentVersion = "";
  try {
    currentVersion = await fs.readFile(versionFilePath, "utf-8");
  } catch (error) {
    // ファイルが存在しない場合はcurrentVersionは空文字列のまま
    if (error.code !== 'ENOENT') throw error;
  }
  
  if(currentVersion !== `${config.type} ${config.standalone ? "standalone" : ""} ${release.tag_name}`){
    console.log(`アップデートが見つかりました: ${release.name}`);

    const version = release.tag_name.replaceAll(".", "_");
    let filename;
    switch(true){
      case (config.type == "prod" && config.standalone):
        filename = `TatehamaATS_${version}-standalone.zip`;
        break;
      case (config.type == "prod" && !config.standalone):
        filename = `TatehamaATS_${version}.zip`;
        break;
      case (config.type == "dev" && config.standalone):
        filename = `TatehamaATS_${version}-dev-standalone.zip`;
        break;
      case (config.type == "dev" && !config.standalone):
        filename = `TatehamaATS_${version}-dev.zip`;
        break;
    }

    console.log(`ダウンロード中: ${filename}`);
    const downloadURL = `https://github.com/${ATS_REPO_OWNER}/${ATS_REPO_NAME}/releases/download/${release.tag_name}/${filename}`;
    const downloadRequest = await fetch(downloadURL, {
      method: "GET",
      cache: "no-cache"
    });

    if (!downloadRequest.ok) {
      throw new Error(`ファイルのダウンロードに失敗しました: ${downloadRequest.status} ${downloadRequest.statusText} (${downloadURL})`);
    }

    const download = await downloadRequest.arrayBuffer();

    console.log("ファイルを展開しています...");
    const zip = await JSZip.loadAsync(download);
    const extractionPromises = [];

    zip.forEach((relativePath, zipEntry) => {
      // ディレクトリではなくファイルのみを処理対象とする
      if (!zipEntry.dir) {
        const destPath = path.join(baseDir, relativePath);
        // ファイルを非同期で展開し、書き込むPromiseを作成
        const promise = zipEntry.async("nodebuffer").then(async (content) => {
          // 必要に応じてディレクトリを作成
          await fs.mkdir(path.dirname(destPath), { recursive: true });
          return fs.writeFile(destPath, content);
        });
        extractionPromises.push(promise);
      }
    });

    await Promise.all(extractionPromises);
    console.log("展開が完了しました。");

    await fs.writeFile(versionFilePath, `${config.type} ${config.standalone ? "standalone" : ""} ${release.tag_name}`);
  }

  // 'detached: true' を指定することで、親プロセス (このスクリプト) から切り離して
  // 独立したプロセスとして .exe を起動します。
  const child = spawn(exePath, [], {
    detached: true,
    stdio: "ignore", // 親プロセスが子の入出力を待たないようにします
  });

  // 親プロセスのイベントループが、子の終了を待たずに終了できるようにします。
  child.unref();
})();
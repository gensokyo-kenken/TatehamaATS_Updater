const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const seaConfigPath = 'sea-config.json'; // webpackが実行された後にbuild.jsが実行されるので、パスはルートからのままでOK
const blobPath = 'dist/TatehamaATS_Updater.blob';
const exeName = 'TatehamaATS_Updater.exe';

async function build() {
  try {
    console.log('1. Generating SEA blob...');
    execSync(`node --experimental-sea-config ${seaConfigPath}`, { stdio: 'inherit' });
    console.log('Blob generated successfully.');

    console.log('2. Creating executable...');
    const nodeExePath = process.execPath;
    fs.copyFileSync(nodeExePath, exeName);
    console.log(`Copied node.exe to ${exeName}.`);

    console.log('3. Injecting blob into executable...');
    // postjectにリソースを注入させます。
    // NODE_SEA_BLOB は予約されたリソース名です。
    execSync(`npx postject ${exeName} NODE_SEA_BLOB ${blobPath} --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2`, { stdio: 'inherit' });
    console.log('Blob injected successfully.');

  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  } finally {
    // 後片付け
    // distフォルダごと削除する
    const distPath = path.join(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      fs.rmSync(distPath, { recursive: true, force: true });
      console.log(`Cleaned up ${distPath}.`);
    }
  }
  console.log(`\nBuild successful! Executable created at: ${path.join(process.cwd(), exeName)}`);
}

build();
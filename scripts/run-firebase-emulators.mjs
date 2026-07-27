#!/usr/bin/env node

import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const firebaseCli = require.resolve('firebase-tools/lib/bin/firebase.js');
const javaHomes = [
  '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home',
  '/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home',
];

function environmentWithSupportedJava() {
  const environment = { ...process.env };
  const installedJavaHome = javaHomes.find(existsSync);

  if (installedJavaHome) {
    environment.JAVA_HOME = installedJavaHome;
    environment.PATH = `${join(installedJavaHome, 'bin')}${delimiter}${environment.PATH ?? ''}`;
  }

  const versionCheck = spawnSync('java', ['-version'], {
    encoding: 'utf8',
    env: environment,
  });
  const output = `${versionCheck.stdout ?? ''}${versionCheck.stderr ?? ''}`;
  const version = output.match(/version "(?:1\.)?(\d+)/)?.[1];

  if (!version || Number(version) < 21) {
    console.error(
      'Firebase Emulator Suite requer Java 21 ou mais recente. Instale openjdk@21 e tente novamente.',
    );
    process.exit(1);
  }

  return environment;
}

const result = spawnSync(process.execPath, [firebaseCli, ...process.argv.slice(2)], {
  env: environmentWithSupportedJava(),
  stdio: 'inherit',
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);

import fs from 'fs';
import path from 'path';

const EXCLUDE_DIRS = ['node_modules', '.git', 'dist', '.next', '.ais'];
const EXCLUDE_FILES = ['.env', 'package-lock.json', 'source_manifest.json'];

function getFiles(dir, baseDir = dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const relativePath = path.relative(baseDir, filePath);
    const stat = fs.statSync(filePath);

    if (stat && stat.isDirectory()) {
      if (!EXCLUDE_DIRS.includes(file)) {
        results = results.concat(getFiles(filePath, baseDir));
      }
    } else {
      if (!EXCLUDE_FILES.includes(file)) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          results.push({
            path: relativePath,
            content: content
          });
        } catch (e) {
          console.error(`Could not read file ${filePath}:`, e.message);
        }
      }
    }
  });
  return results;
}

try {
  const rootDir = process.cwd();
  const sourceFiles = getFiles(rootDir);
  
  if (!fs.existsSync(path.join(rootDir, 'public'))) {
    fs.mkdirSync(path.join(rootDir, 'public'));
  }
  
  fs.writeFileSync(
    path.join(rootDir, 'public/source_manifest.json'),
    JSON.stringify(sourceFiles)
  );
  console.log('Source manifest generated successfully.');
} catch (error) {
  console.error('Failed to generate source manifest:', error);
  process.exit(1);
}

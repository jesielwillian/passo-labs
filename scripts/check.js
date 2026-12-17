import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const roots = ['api', 'server', 'assets/js', 'admin', 'entregador', 'tests', 'scripts'];
const ignored = new Set(['node_modules', '.git', '.vercel']);
const files = [];
async function collect(directory) {
    let entries;
    try {
        entries = await readdir(directory, { withFileTypes: true });
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return;
        throw error;
    }
    for (const entry of entries) {
        if (ignored.has(entry.name))
            continue;
        const target = path.join(directory, entry.name);
        if (entry.isDirectory())
            await collect(target);
        else if (entry.isFile() && entry.name.endsWith('.js'))
            files.push(target);
    }
}
for (const root of roots)
    await collect(root);
let failed = false;
for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) {
        failed = true;
        process.stderr.write(`${file}\n${result.stderr || result.stdout}`);
    }
}
if (failed)
    process.exit(1);
console.log(`Sintaxe JavaScript válida: ${files.length} arquivos verificados.`);


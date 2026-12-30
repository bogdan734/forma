const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');

test('ни одно имя не объявлено в двух файлах страницы: иначе она не откроется', () => {
  const root = join(__dirname, '../../prototype'), page = vm.createContext({}), bad = [];
  // Повтор имени браузер замечает до запуска файла, поэтому сама страница здесь не нужна
  for (const [, f] of readFileSync(join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/[^"]+)"/g)) try { vm.runInContext(readFileSync(join(root, f), 'utf8'), page, { filename: f }) } catch (e) { if (e.name === 'SyntaxError') bad.push(`${f}: ${e.message}`) }
  assert.deepEqual(bad, []);
});

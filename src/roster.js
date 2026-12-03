// 학생 명단(엑셀/CSV) 읽기, 양식 만들기, 임시 비밀번호 생성
const crypto = require('node:crypto');
const ExcelJS = require('exceljs');

const LETTERS = 'abcdefghjkmnpqrstuvwxyz'; // 헷갈리는 i, l, o 제외
const DIGITS = '23456789';                  // 0, 1 제외
const pick = (set, n) => Array.from({ length: n }, () => set[crypto.randomInt(set.length)]).join('');
const randomPassword = () => pick(LETTERS, 4) + pick(DIGITS, 4);

function cellText(v) {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map((r) => r.text).join('');
    if (v.text != null) return String(v.text);
    if (v.result != null) return String(v.result);
    if (v instanceof Date) return v.toISOString().slice(0, 10);
  }
  return String(v);
}

function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

async function readTable(buffer, filename = '') {
  if (/\.csv$/i.test(filename)) return parseCsv(buffer.toString('utf8').replace(/^﻿/, ''));
  if (/\.xls$/i.test(filename)) throw new Error('예전 형식(.xls)은 읽을 수 없어요. 엑셀에서 .xlsx로 저장한 뒤 올려 주세요.');
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer); } catch { throw new Error('엑셀 파일을 읽지 못했어요. .xlsx 또는 .csv 파일인지 확인해 주세요.'); }
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (r) => rows.push(r.values.slice(1).map(cellText)));
  return rows;
}

const HEADERS = {
  student_no: /^(학번|학생번호)$/,
  name: /^(이름|성명|학생명|학생\s*이름)$/,
  password: /^(비밀번호|초기\s*비밀번호|password)/i,
  grade: /^학년$/,
  class_no: /^(반|학급)$/,
  number: /^(번호|출석\s*번호)$/,
};

// 명단 표를 학생 목록으로 바꿉니다. 행마다 오류가 있으면 error에 이유를 적어요.
async function parseRoster(buffer, filename) {
  const table = await readTable(buffer, filename);
  const headerIdx = table.slice(0, 10).findIndex((r) => r.some((c) => HEADERS.name.test(c.trim())));
  if (headerIdx < 0) throw new Error("첫 줄에 '이름' 열이 있어야 해요. 양식 파일을 받아서 써 보세요.");
  const header = table[headerIdx].map((c) => c.trim());
  const col = Object.fromEntries(Object.entries(HEADERS).map(([k, re]) => [k, header.findIndex((h) => re.test(h))]));
  if (col.student_no < 0 && (col.grade < 0 || col.class_no < 0 || col.number < 0))
    throw new Error("'학번' 열, 또는 '학년'·'반'·'번호' 열이 필요해요.");

  const seen = new Set();
  const rows = [];
  table.slice(headerIdx + 1).forEach((r, i) => {
    const get = (k) => (col[k] >= 0 ? String(r[col[k]] ?? '').trim() : '');
    const name = get('name');
    let no = get('student_no').replace(/\s|-/g, '');
    if (!no && get('grade')) no = `${get('grade')}${get('class_no').padStart(2, '0')}${get('number').padStart(2, '0')}`;
    if (!name && !no) return; // 빈 줄
    const row = { line: headerIdx + i + 2, student_no: no, name, password: get('password') };
    if (!name) row.error = '이름이 비어 있어요';
    else if (!/^[1-6]\d{4}$/.test(no) || no.slice(1, 3) === '00' || no.slice(3) === '00') row.error = '학번은 5자리예요 (예: 30215)';
    else if (row.password && row.password.length < 4) row.error = '비밀번호는 4자 이상이어야 해요';
    else if (seen.has(no)) row.error = '파일 안에 같은 학번이 또 있어요';
    seen.add(no);
    rows.push(row);
  });
  return { rows, hasPasswordColumn: col.password >= 0 };
}

async function templateWorkbook() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('학생 명단');
  ws.columns = [
    { header: '학번', key: 'no', width: 12 },
    { header: '이름', key: 'name', width: 14 },
    { header: '비밀번호(선택)', key: 'pw', width: 18 },
  ];
  ws.addRows([
    { no: '30101', name: '김하늘', pw: '' },
    { no: '30102', name: '이바다', pw: '' },
    { no: '30103', name: '박솔', pw: 'sol2026' },
  ]);
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3EEE3' } };
  ws.getColumn('no').numFmt = '@';
  const guide = wb.addWorksheet('작성 방법');
  [
    ['학생 명단 작성 방법'],
    [''],
    ['· 학번: 학년 1자리 + 반 2자리 + 번호 2자리 (예: 3학년 1반 5번 → 30105)'],
    ['· 학번 대신 학년 / 반 / 번호 열을 따로 써도 돼요.'],
    ['· 비밀번호 열은 비워 두면, 올릴 때 고른 방식(공통 또는 무작위)으로 정해져요.'],
    ['· 학생은 처음 로그인할 때 비밀번호를 직접 바꾸게 돼요.'],
    ['· 예시 세 줄은 지우고 우리 반 명단을 붙여 넣어 주세요.'],
  ].forEach((r) => guide.addRow(r));
  guide.getColumn(1).width = 80;
  guide.getRow(1).font = { bold: true, size: 13 };
  return wb.xlsx.writeBuffer();
}

module.exports = { parseRoster, templateWorkbook, randomPassword };

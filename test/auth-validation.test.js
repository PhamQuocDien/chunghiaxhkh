'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeIdentity, validateRegistration } = require('../lib/auth-validation');

test('normalizes email and username before saving', () => {
  const result = validateRegistration({
    displayName: '  Dien  ',
    username: '  Dien_2007 ',
    email: '  Dien.Test+v4@Example.com ',
    password: 'correct-horse-123'
  });
  assert.deepEqual(result, {
    data: {
      displayName: 'Dien',
      username: 'dien_2007',
      email: 'dien.test+v4@example.com',
      password: 'correct-horse-123'
    }
  });
});

test('accepts common valid email formats', () => {
  for (const email of ['a@b.co', 'name.last@example.edu.vn', 'first+tag@mail.example.com']) {
    assert.equal(validateRegistration({displayName:'Dien',username:'dien07',email,password:'12345678'}).error, undefined);
  }
});

test('rejects malformed email addresses', () => {
  for (const email of ['dien.example.com', 'dien@localhost', 'dien @example.com', 'dien@example .com', '@example.com', 'dien@@example.com']) {
    assert.equal(validateRegistration({displayName:'Dien',username:'dien07',email,password:'12345678'}).error, 'Email không hợp lệ.');
  }
});

test('rejects missing, short and oversized registration values', () => {
  assert.match(validateRegistration({username:'dien07',email:'dien@example.com',password:'12345678'}).error, /Tên hiển thị/);
  assert.match(validateRegistration({displayName:'Dien',username:'ab',email:'dien@example.com',password:'12345678'}).error, /Tên đăng nhập/);
  assert.match(validateRegistration({displayName:'Dien',username:'dien07',email:'dien@example.com',password:'1234567'}).error, /Mật khẩu/);
  assert.match(validateRegistration({displayName:'Dien',username:'dien07',email:'x'.repeat(155)+'@e.com',password:'12345678'}).error, /Email/);
});

test('normalizes login identity consistently', () => {
  assert.equal(normalizeIdentity('  DIEN.Test@Example.com '), 'dien.test@example.com');
  assert.equal(normalizeIdentity('  DIEN_07 '), 'dien_07');
  assert.equal(normalizeIdentity(null), '');
});

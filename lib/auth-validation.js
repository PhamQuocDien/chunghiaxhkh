'use strict';

function asString(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeIdentity(value) {
  return asString(value).trim().toLowerCase();
}

function validateRegistration(input = {}) {
  const displayName = asString(input.displayName).trim().slice(0, 80);
  const username = normalizeIdentity(input.username);
  const email = normalizeIdentity(input.email);
  const password = asString(input.password);

  if (displayName.length < 2) {
    return { error: 'Tên hiển thị phải có ít nhất 2 ký tự.' };
  }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { error: 'Tên đăng nhập gồm 3–30 ký tự: chữ cái, số, dấu chấm, gạch dưới hoặc gạch ngang.' };
  }
  // The regex intentionally uses \s and an escaped dot (\.) in a regex literal.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return { error: 'Email không hợp lệ.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { error: 'Mật khẩu phải có từ 8 đến 128 ký tự.' };
  }

  return { data: { displayName, username, email, password } };
}

module.exports = { normalizeIdentity, validateRegistration };

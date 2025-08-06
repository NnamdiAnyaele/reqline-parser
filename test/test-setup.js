process.env.NODE_ENV = 'test';
process.env.USE_MOCK_MODEL = '1';

// Suppress console logs during testing unless explicitly needed
if (!process.env.SHOW_TEST_LOGS) {
  console.log = () => {};
  console.info = () => {};
  console.warn = () => {};
}

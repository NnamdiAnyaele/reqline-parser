const { expect } = require('chai');
const buildFullUrl = require('../../../services/utils/build-full-url');

describe('Build Full URL Utility', () => {
  it('should return base URL when no query parameters', () => {
    const result = buildFullUrl('https://api.example.com');
    expect(result).to.equal('https://api.example.com');
  });

  it('should return base URL when query parameters are empty', () => {
    const result = buildFullUrl('https://api.example.com', {});
    expect(result).to.equal('https://api.example.com');
  });

  it('should append single query parameter', () => {
    const result = buildFullUrl('https://api.example.com', { id: '123' });
    expect(result).to.equal('https://api.example.com?id=123');
  });

  it('should append multiple query parameters', () => {
    const result = buildFullUrl('https://api.example.com', {
      id: '123',
      version: 'v1',
      format: 'json',
    });
    expect(result).to.include('https://api.example.com?');
    expect(result).to.include('id=123');
    expect(result).to.include('version=v1');
    expect(result).to.include('format=json');
  });

  it('should handle URL that already has query parameters', () => {
    const result = buildFullUrl('https://api.example.com?existing=param', {
      new: 'value',
    });
    expect(result).to.equal('https://api.example.com?existing=param&new=value');
  });

  it('should handle numeric query parameter values', () => {
    const result = buildFullUrl('https://api.example.com', {
      refid: 1920933,
      count: 10,
    });
    expect(result).to.include('refid=1920933');
    expect(result).to.include('count=10');
  });
});

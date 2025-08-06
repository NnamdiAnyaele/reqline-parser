const { expect } = require('chai');
const validateReqline = require('../../../services/reqline/validate-reqline');

describe('Reqline Validation Service', () => {
  describe('Valid Reqline Statements', () => {
    it('should parse basic GET request successfully', () => {
      const reqline = 'HTTP GET | URL https://dummyjson.com/quotes/3';
      const result = validateReqline(reqline);

      expect(result).to.deep.equal({
        method: 'GET',
        url: 'https://dummyjson.com/quotes/3',
        headers: undefined,
        query: undefined,
        body: undefined,
      });
    });

    it('should parse GET request with query parameters', () => {
      const reqline = 'HTTP GET | URL https://dummyjson.com/quotes/3 | QUERY {"refid": 1920933}';
      const result = validateReqline(reqline);

      expect(result).to.deep.equal({
        method: 'GET',
        url: 'https://dummyjson.com/quotes/3',
        headers: undefined,
        query: { refid: 1920933 },
        body: undefined,
      });
    });

    it('should parse POST request with body', () => {
      const reqline =
        'HTTP POST | URL https://api.example.com | BODY {"name": "John", "email": "john@example.com"}';
      const result = validateReqline(reqline);

      expect(result).to.deep.equal({
        method: 'POST',
        url: 'https://api.example.com',
        headers: undefined,
        query: undefined,
        body: { name: 'John', email: 'john@example.com' },
      });
    });

    it('should parse request with headers, query, and body', () => {
      const reqline =
        'HTTP POST | URL https://api.example.com | HEADERS {"Content-Type": "application/json"} | QUERY {"version": "v1"} | BODY {"data": "test"}';
      const result = validateReqline(reqline);

      expect(result).to.deep.equal({
        method: 'POST',
        url: 'https://api.example.com',
        headers: { 'Content-Type': 'application/json' },
        query: { version: 'v1' },
        body: { data: 'test' },
      });
    });

    it('should handle different ordering of optional parameters', () => {
      const reqline =
        'HTTP GET | URL https://api.example.com | BODY {"test": true} | HEADERS {"Auth": "token"} | QUERY {"id": 123}';
      const result = validateReqline(reqline);

      expect(result.method).to.equal('GET');
      expect(result.url).to.equal('https://api.example.com');
      expect(result.headers).to.deep.equal({ Auth: 'token' });
      expect(result.query).to.deep.equal({ id: 123 });
      expect(result.body).to.deep.equal({ test: true });
    });
  });

  describe('Invalid Reqline Statements - Missing Required Elements', () => {
    it('should throw error for missing HTTP keyword', () => {
      const reqline = 'URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Missing required HTTP keyword');
    });

    it('should throw error for missing URL keyword', () => {
      const reqline = 'HTTP GET';
      expect(() => validateReqline(reqline)).to.throw('Missing required URL keyword');
    });

    it('should throw error for empty reqline statement', () => {
      expect(() => validateReqline('')).to.throw('Empty reqline statement');
    });

    it('should throw error for null reqline statement', () => {
      expect(() => validateReqline(null)).to.throw('Missing required reqline statement');
    });
  });

  describe('Invalid HTTP Methods', () => {
    it('should throw error for invalid HTTP method', () => {
      const reqline = 'HTTP PUT | URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw(
        'Invalid HTTP method. Only GET and POST are supported'
      );
    });

    it('should throw error for lowercase HTTP method', () => {
      const reqline = 'HTTP get | URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('HTTP method must be uppercase');
    });

    it('should throw error for missing HTTP method value', () => {
      const reqline = 'HTTP | URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Missing HTTP method');
    });
  });

  describe('Invalid Spacing and Formatting', () => {
    it('should throw error for invalid pipe spacing - no space before', () => {
      const reqline = 'HTTP GET| URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Invalid spacing around pipe delimiter');
    });

    it('should throw error for invalid pipe spacing - no space after', () => {
      const reqline = 'HTTP GET |URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Invalid spacing around pipe delimiter');
    });

    it('should throw error for multiple spaces', () => {
      const reqline = 'HTTP  GET | URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw(
        'Multiple spaces found where single space expected'
      );
    });

    it('should throw error for lowercase keywords', () => {
      const reqline = 'http GET | URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Keywords must be uppercase');
    });

    it('should throw error for missing space after keyword', () => {
      const reqline = 'HTTP| URL https://api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Missing space after keyword');
    });
  });

  describe('Invalid JSON Formatting', () => {
    it('should throw error for invalid JSON in HEADERS', () => {
      const reqline = 'HTTP GET | URL https://api.example.com | HEADERS {invalid json}';
      expect(() => validateReqline(reqline)).to.throw('Invalid JSON format in HEADERS section');
    });

    it('should throw error for invalid JSON in QUERY', () => {
      const reqline = 'HTTP GET | URL https://api.example.com | QUERY {invalid: json}';
      expect(() => validateReqline(reqline)).to.throw('Invalid JSON format in QUERY section');
    });

    it('should throw error for invalid JSON in BODY', () => {
      const reqline = 'HTTP POST | URL https://api.example.com | BODY {invalid json}';
      expect(() => validateReqline(reqline)).to.throw('Invalid JSON format in BODY section');
    });
  });

  describe('Invalid URL Format', () => {
    it('should throw error for missing URL protocol', () => {
      const reqline = 'HTTP GET | URL api.example.com';
      expect(() => validateReqline(reqline)).to.throw('Invalid URL format');
    });

    it('should throw error for empty URL value', () => {
      const reqline = 'HTTP GET | URL ';
      expect(() => validateReqline(reqline)).to.throw('Missing URL value');
    });
  });

  describe('Unknown Keywords', () => {
    it('should throw error for unknown keyword', () => {
      const reqline = 'HTTP GET | URL https://api.example.com | UNKNOWN {"test": true}';
      expect(() => validateReqline(reqline)).to.throw('Unknown keyword: UNKNOWN');
    });
  });
});

const { expect } = require('chai');
const request = require('supertest');
const app = require('../../../app');

describe('Reqline Parser Endpoint Integration Tests', () => {
  describe('POST / - Valid Requests', () => {
    it('should process basic GET request successfully', async () => {
      const reqline = 'HTTP GET | URL https://dummyjson.com/quotes/3';

      const response = await request(app).post('/').send({ reqline }).expect(200);

      expect(response.body).to.have.property('request');
      expect(response.body).to.have.property('response');
      expect(response.body.request.full_url).to.equal('https://dummyjson.com/quotes/3');
      expect(response.body.response).to.have.property('http_status');
      expect(response.body.response).to.have.property('duration');
      expect(response.body.response).to.have.property('request_start_timestamp');
      expect(response.body.response).to.have.property('request_stop_timestamp');
      expect(response.body.response).to.have.property('response_data');
    });

    it('should process GET request with query parameters', async () => {
      const reqline = 'HTTP GET | URL https://dummyjson.com/quotes/3 | QUERY {"refid": 1920933}';

      const response = await request(app).post('/').send({ reqline }).expect(200);

      expect(response.body.request.query).to.deep.equal({ refid: 1920933 });
      expect(response.body.request.full_url).to.equal(
        'https://dummyjson.com/quotes/3?refid=1920933'
      );
    });

    it('should include timing information in response', async () => {
      const reqline = 'HTTP GET | URL https://dummyjson.com/quotes/1';

      const response = await request(app).post('/').send({ reqline }).expect(200);

      expect(response.body.response.duration).to.be.a('number');
      expect(response.body.response.duration).to.be.above(0);
      expect(response.body.response.request_start_timestamp).to.be.a('number');
      expect(response.body.response.request_stop_timestamp).to.be.a('number');
      expect(response.body.response.request_stop_timestamp).to.be.above(
        response.body.response.request_start_timestamp
      );
    });
  });

  describe('POST / - Error Handling', () => {
    it('should return 400 for missing reqline parameter', async () => {
      const response = await request(app).post('/').send({}).expect(400);

      expect(response.body).to.have.property('error', true);
      expect(response.body).to.have.property('message');
      expect(response.body.message).to.include('Missing required reqline parameter');
    });

    it('should return 400 for invalid HTTP method', async () => {
      const reqline = 'HTTP PUT | URL https://api.example.com';

      const response = await request(app).post('/').send({ reqline }).expect(400);

      expect(response.body).to.have.property('error', true);
      expect(response.body.message).to.include('Invalid HTTP method');
    });

    it('should return 400 for missing required HTTP keyword', async () => {
      const reqline = 'URL https://api.example.com';

      const response = await request(app).post('/').send({ reqline }).expect(400);

      expect(response.body).to.have.property('error', true);
      expect(response.body.message).to.include('Missing required HTTP keyword');
    });

    it('should return 400 for invalid spacing around pipe', async () => {
      const reqline = 'HTTP GET| URL https://api.example.com';

      const response = await request(app).post('/').send({ reqline }).expect(400);

      expect(response.body).to.have.property('error', true);
      expect(response.body.message).to.include('Invalid spacing around pipe delimiter');
    });

    it('should return 400 for invalid JSON in sections', async () => {
      const reqline = 'HTTP GET | URL https://api.example.com | QUERY {invalid json}';

      const response = await request(app).post('/').send({ reqline }).expect(400);

      expect(response.body).to.have.property('error', true);
      expect(response.body.message).to.include('Invalid JSON format in QUERY section');
    });
  });

  describe('POST / - Edge Cases', () => {
    it('should handle complex nested JSON in body', async () => {
      const complexJson = {
        user: {
          name: 'John Doe',
          preferences: {
            theme: 'dark',
            notifications: true,
          },
          tags: ['developer', 'nodejs'],
        },
      };

      const reqline = `HTTP POST | URL https://httpbin.org/post | BODY ${JSON.stringify(complexJson)}`;

      const response = await request(app).post('/').send({ reqline }).expect(200);

      expect(response.body.request.body).to.deep.equal(complexJson);
    });

    it('should handle special characters in query parameters', async () => {
      const reqline =
        'HTTP GET | URL https://httpbin.org/get | QUERY {"search": "hello world", "filter": "type:test"}';

      const response = await request(app).post('/').send({ reqline }).expect(200);

      expect(response.body.request.query).to.deep.equal({
        search: 'hello world',
        filter: 'type:test',
      });
      expect(response.body.request.full_url).to.include('search=hello+world');
      expect(response.body.request.full_url).to.include('filter=type%3Atest');
    });
  });
});

const { appLogger } = require('@app-core/logger');
const httpRequest = require('@app-core/http-request');
const validateReqline = require('./validate-reqline');
const buildFullUrl = require('../utils/build-full-url');

/**
 * Parse and execute a reqline statement
 * This is the main service function that handles client requests
 *
 * @param {string} reqlineStatement - The reqline statement to parse and execute
 * @returns {Promise<Object>} Formatted response with request and response data
 * @throws {Error} When parsing or execution fails
 *
 * @example
 * const result = await parseReqlineService('HTTP GET | URL https://api.example.com | QUERY {"id": 123}');
 */
async function parseReqlineService(reqlineStatement) {
  appLogger.info('Processing reqline statement', { reqline: reqlineStatement });

  // Step 1: Validate and parse the reqline statement
  const parsedReqline = validateReqline(reqlineStatement);

  // Step 2: Build the full URL with query parameters
  const fullUrl = buildFullUrl(parsedReqline.url, parsedReqline.query);

  // Step 3: Execute the HTTP request using @app-core/http-request
  const startTimestamp = Date.now();

  try {
    const requestConfig = {
      method: parsedReqline.method.toLowerCase(),
      url: fullUrl,
      headers: parsedReqline.headers || {},
    };

    // Add body for POST requests
    if (parsedReqline.method === 'POST' && parsedReqline.body) {
      requestConfig.data = parsedReqline.body;
    }

    const response = await httpRequest(requestConfig);
    const stopTimestamp = Date.now();

    // Step 4: Return formatted response
    return {
      request: {
        query: parsedReqline.query || {},
        body: parsedReqline.body || {},
        headers: parsedReqline.headers || {},
        full_url: fullUrl,
      },
      response: {
        http_status: response.status,
        duration: stopTimestamp - startTimestamp,
        request_start_timestamp: startTimestamp,
        request_stop_timestamp: stopTimestamp,
        response_data: response.data,
      },
    };
  } catch (error) {
    const stopTimestamp = Date.now();

    // Handle HTTP errors - return response data even for error status codes
    if (error.response) {
      return {
        request: {
          query: parsedReqline.query || {},
          body: parsedReqline.body || {},
          headers: parsedReqline.headers || {},
          full_url: fullUrl,
        },
        response: {
          http_status: error.response.status,
          duration: stopTimestamp - startTimestamp,
          request_start_timestamp: startTimestamp,
          request_stop_timestamp: stopTimestamp,
          response_data: error.response.data,
        },
      };
    }

    // Re-throw other errors to be handled by the endpoint
    throw new Error(`HTTP Request failed: ${error.message}`);
  }
}

module.exports = parseReqlineService;

const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const ReqlineMessages = require('@app-core/messages/reqline');

/**
 * Validate and parse a reqline statement
 * Implements strict syntax validation without regex
 *
 * @param {string} reqlineStatement - The reqline statement to validate
 * @returns {Object} Parsed reqline components
 * @throws {Error} When validation fails with specific error messages
 */
function validateReqline(reqlineStatement) {
  // Basic structure validation
  if (!reqlineStatement || typeof reqlineStatement !== 'string') {
    throwAppError(ReqlineMessages.MISSING_REQLINE_STATEMENT, ERROR_CODE.INVLDDATA);
  }

  if (reqlineStatement.trim().length === 0) {
    throwAppError(ReqlineMessages.EMPTY_REQLINE_STATEMENT, ERROR_CODE.INVLDDATA);
  }

  // Split by pipe delimiter with strict validation
  const segments = splitByPipeDelimiter(reqlineStatement);

  // Parse each segment
  const parsedSegments = parseSegments(segments);

  // Validate required segments
  validateRequiredSegments(parsedSegments);

  return {
    method: parsedSegments.HTTP.method,
    url: parsedSegments.URL.url,
    headers: parsedSegments.HEADERS?.headers,
    query: parsedSegments.QUERY?.query,
    body: parsedSegments.BODY?.body,
  };
}

/**
 * Split reqline statement by pipe delimiter with spacing validation
 * @private
 * @param {string} reqlineStatement - Statement to split
 * @returns {Array<string>} Array of segments
 */
function splitByPipeDelimiter(reqlineStatement) {
  const segments = [];
  let currentSegment = '';

  for (let i = 0; i < reqlineStatement.length; i++) {
    const char = reqlineStatement[i];
    const prevChar = i > 0 ? reqlineStatement[i - 1] : '';
    const nextChar = i < reqlineStatement.length - 1 ? reqlineStatement[i + 1] : '';

    if (char === '|') {
      // Validate spacing around pipe
      if (prevChar !== ' ' || nextChar !== ' ') {
        throwAppError(ReqlineMessages.INVALID_PIPE_SPACING, ERROR_CODE.VALIDATIONERR);
      }

      segments.push(currentSegment.trim());
      currentSegment = '';
      i++; // Skip the space after pipe
    } else {
      currentSegment += char;
    }
  }

  segments.push(currentSegment.trim());
  return segments.filter((segment) => segment.length > 0);
}

/**
 * Parse individual segments into components
 * @private
 * @param {Array<string>} segments - Segments to parse
 * @returns {Object} Parsed segments object
 */
function parseSegments(segments) {
  const parsedSegments = {};

  for (const segment of segments) {
    const parsed = parseSegment(segment);
    parsedSegments[parsed.keyword] = parsed;
  }

  return parsedSegments;
}

/**
 * Parse a single segment
 * @private
 * @param {string} segment - Segment to parse
 * @returns {Object} Parsed segment data
 */
function parseSegment(segment) {
  const spaceIndex = segment.indexOf(' ');

  if (spaceIndex === -1) {
    throwAppError(ReqlineMessages.MISSING_SPACE_AFTER_KEYWORD, ERROR_CODE.VALIDATIONERR);
  }

  const keyword = segment.substring(0, spaceIndex);
  const value = segment.substring(spaceIndex + 1);

  // Validate keyword is uppercase
  if (keyword !== keyword.toUpperCase()) {
    throwAppError(ReqlineMessages.KEYWORDS_MUST_BE_UPPERCASE, ERROR_CODE.VALIDATIONERR);
  }

  // Check for multiple spaces
  if (segment.includes('  ')) {
    throwAppError(ReqlineMessages.MULTIPLE_SPACES_FOUND, ERROR_CODE.VALIDATIONERR);
  }

  return parseKeywordValue(keyword, value);
}

/**
 * Parse keyword-value pairs
 * @private
 * @param {string} keyword - Keyword type
 * @param {string} value - Value to parse
 * @returns {Object} Parsed data
 */
function parseKeywordValue(keyword, value) {
  switch (keyword) {
    case 'HTTP':
      return parseHttpKeyword(value);
    case 'URL':
      return parseUrlKeyword(value);
    case 'HEADERS':
      return parseJsonKeyword(keyword, value, 'headers');
    case 'QUERY':
      return parseJsonKeyword(keyword, value, 'query');
    case 'BODY':
      return parseJsonKeyword(keyword, value, 'body');
    default:
      throwAppError(`Unknown keyword: ${keyword}`, ERROR_CODE.VALIDATIONERR);
  }
}

/**
 * Parse HTTP method keyword
 * @private
 */
function parseHttpKeyword(value) {
  if (!value || value.trim().length === 0) {
    throwAppError(ReqlineMessages.MISSING_HTTP_METHOD, ERROR_CODE.VALIDATIONERR);
  }

  const method = value.trim();

  if (method !== method.toUpperCase()) {
    throwAppError(ReqlineMessages.HTTP_METHOD_MUST_BE_UPPERCASE, ERROR_CODE.VALIDATIONERR);
  }

  if (method !== 'GET' && method !== 'POST') {
    throwAppError(ReqlineMessages.INVALID_HTTP_METHOD, ERROR_CODE.VALIDATIONERR);
  }

  return { keyword: 'HTTP', method };
}

/**
 * Parse URL keyword
 * @private
 */
function parseUrlKeyword(value) {
  if (!value || value.trim().length === 0) {
    throwAppError(ReqlineMessages.MISSING_URL_VALUE, ERROR_CODE.VALIDATIONERR);
  }

  const url = value.trim();

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    throwAppError(ReqlineMessages.INVALID_URL_FORMAT, ERROR_CODE.VALIDATIONERR);
  }

  return { keyword: 'URL', url };
}

/**
 * Parse JSON keywords (HEADERS, QUERY, BODY)
 * @private
 */
function parseJsonKeyword(keyword, value, propertyName) {
  if (!value || value.trim().length === 0) {
    throwAppError(`Missing ${keyword} value`, ERROR_CODE.VALIDATIONERR);
  }

  let jsonData;
  try {
    jsonData = JSON.parse(value);
  } catch (error) {
    throwAppError(`Invalid JSON format in ${keyword} section`, ERROR_CODE.VALIDATIONERR);
  }

  const result = { keyword };
  result[propertyName] = jsonData;
  return result;
}

/**
 * Validate required segments are present
 * @private
 */
function validateRequiredSegments(parsedSegments) {
  if (!parsedSegments.HTTP) {
    throwAppError(ReqlineMessages.MISSING_REQUIRED_HTTP_KEYWORD, ERROR_CODE.VALIDATIONERR);
  }

  if (!parsedSegments.URL) {
    throwAppError(ReqlineMessages.MISSING_REQUIRED_URL_KEYWORD, ERROR_CODE.VALIDATIONERR);
  }
}

module.exports = validateReqline;

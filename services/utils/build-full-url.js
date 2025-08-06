/**
 * Build full URL with query parameters
 * @param {string} baseUrl - Base URL
 * @param {Object} [queryParams] - Query parameters object
 * @returns {string} Full URL with query string
 */
function buildFullUrl(baseUrl, queryParams) {
  if (!queryParams || Object.keys(queryParams).length === 0) {
    return baseUrl;
  }

  const queryString = new URLSearchParams();

  for (const [key, value] of Object.entries(queryParams)) {
    queryString.append(key, value);
  }

  const queryStr = queryString.toString();
  if (queryStr) {
    return baseUrl + (baseUrl.includes('?') ? '&' : '?') + queryStr;
  }

  return baseUrl;
}

module.exports = buildFullUrl;

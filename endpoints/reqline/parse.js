const { createHandler } = require('@app-core/server');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const parseReqlineService = require('../../services/reqline/parse-reqline');

/**
 * Main reqline parser endpoint
 * Accepts POST requests with reqline statements and returns parsed results
 *
 * @route POST /
 * @param {Object} rc - Request context from createHandler
 * @param {Object} helpers - Helper functions provided by createHandler
 * @returns {Object} Response object with status and data
 */
module.exports = createHandler({
  path: '/',
  method: 'post',
  async handler(rc, helpers) {
    try {
      const { reqline } = rc.body;

      // Validate reqline parameter
      if (!reqline || typeof reqline !== 'string') {
        throwAppError('Missing required reqline parameter', ERROR_CODE.INVLDDATA);
      }

      // Process the reqline statement using the service
      const result = await parseReqlineService(reqline.trim());

      return {
        status: helpers.http_statuses.HTTP_200_OK,
        data: result,
      };
    } catch (error) {
      // Let the framework handle the error - it will return 400 with error message
      throw error;
    }
  },
});

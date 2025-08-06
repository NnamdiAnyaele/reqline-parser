# Resilience17 ReqLine Parser Assessment

This project is a curl-like tool parser built for the Resilience17 Backend Assessment. It follows the MVC architecture and incorporates clean OOP concepts such as repositories and proxies/interactors to abstract dependencies. It also adheres to functional programming paradigms and JavaScript conventions.

# Data Flow Overview

The typical flow of data is:

**Client Request → Server Function → Middleware (Optional) → Endpoint Handler → Client Request Service Function → Third Party Request**

The ReqLine parser accepts HTTP-like statements in a specific format, validates them without using regex, executes the corresponding HTTP requests, and returns detailed response information.

---

# Programming Conventions

This project strictly follows Resilience17 conventions:

- Files that export a function should start with a verb to indicate an action; otherwise, they should be named as nouns.
- Exports from a file should match the file name to enable easy identification of resources.
- Use **kebab-case** for filenames.
- Use **camelCase** for functions and variable names.
- Use **snake_case** for request and response payloads.

---

# ReqLine Syntax Specification

The parser accepts statements in the following format:

```
HTTP [method] | URL [URL value] | HEADERS [header json value] | QUERY [query value json] | BODY [body value json]
```

## Syntax Rules

- All keywords are UPPERCASE: `HTTP`, `HEADERS`, `QUERY`, `BODY`
- Single delimiter: pipe `|`
- Exactly one space on each side of keywords and delimiters
- HTTP methods: `GET` or `POST` only (uppercase)
- `HTTP` and `URL` are required and must appear in that fixed order
- Other keywords (`HEADERS`, `QUERY`, `BODY`) can appear in any order or be omitted

## Valid Examples

```javascript
// Basic GET request
"HTTP GET | URL https://dummyjson.com/quotes/3"

// GET with query parameters  
"HTTP GET | URL https://dummyjson.com/quotes/3 | QUERY {\"refid\": 1920933}"

// GET with headers and query
"HTTP GET | URL https://dummyjson.com/quotes/3 | HEADERS {\"Content-Type\": \"application/json\"} | QUERY {\"refid\": 1920933}"

// POST with body
"HTTP POST | URL https://api.example.com | BODY {\"name\": \"John\", \"email\": \"john@example.com\"}"

// All parameters with flexible ordering
"HTTP POST | URL https://api.example.com | QUERY {\"version\": \"v1\"} | HEADERS {\"Authorization\": \"Bearer token\"} | BODY {\"data\": \"test\"}"
```

---

# Folder Overview

## Core Folder

The `core` folder defines abstractions for common dependencies used in developing backend applications in Node.js. These include:

- Express server management
- HTTP request handling  
- Error management
- Logging utilities
- Data validation
- Message management

Each subfolder is a local library that can be imported into your code like so: `@app-core/{foldername}`.

## Project Structure

```
reqline-parser/
├── app.js                          # Application entry point
├── endpoints/
│   └── reqline/
│       └── parse.js                # Main ReqLine parsing endpoint
├── services/
│   ├── reqline/
│   │   ├── parse-reqline.js        # Main orchestration service
│   │   └── validate-reqline.js     # Validation service (no regex)
│   └── utils/
│       └── build-full-url.js       # URL building utility
├── messages/
│   └── reqline.js                  # Error messages by resource
├── test/                           # Test suite using Mocha & Chai
│   ├── endpoints/
│   │   └── reqline/
│   │       └── parse.test.js       # Endpoint integration tests
│   └── services/
│       ├── reqline/
│       │   ├── validate-reqline.test.js    # Validation unit tests
│       │   └── parse-reqline.test.js       # Service unit tests
│       └── utils/
│           └── build-full-url.test.js      # Utility tests
├── core/                           # @app-core modules (from template)
├── package.json                    # Dependencies and scripts
├── .env.example                    # Environment configuration
└── README.md                       # This documentation
```

---

# Entry Point and Endpoints

The entry point to the application is `app.js`, which creates the Express app using `@app-core/server` and registers endpoints defined in the `endpoints` folder.

The ReqLine endpoint is organized in the `endpoints/reqline` folder. The endpoint file uses the `createHandler` function to define the route and its corresponding controller/handler.

## Main Endpoint

**Filename: /endpoints/reqline/parse.js**

```javascript
const { createHandler } = require('@app-core/server');
const parseReqlineService = require('../../services/reqline/parse-reqline');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');

module.exports = createHandler({
  path: '/',
  method: 'post',
  async handler(rc, helpers) {
    const { reqline } = rc.body;

    if (!reqline || typeof reqline !== 'string') {
      throwAppError('Missing required reqline parameter', ERROR_CODE.INVLDDATA);
    }

    const result = await parseReqlineService(reqline.trim());

    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data: result,
    };
  },
});
```

---

# Services

Services are functions that perform specific units of work. The ReqLine parser implements three main services:

## Main Parsing Service

**Filename: /services/reqline/parse-reqline.js**

This is the main orchestration service that:
1. Validates the reqline statement using the validation service
2. Builds the full URL with query parameters using the utility service  
3. Executes the HTTP request using `@app-core/http-request`
4. Returns formatted response data with timing information

```javascript
async function parseReqlineService(reqlineStatement) {
  appLogger.info('Processing reqline statement', { reqline: reqlineStatement });

  // Step 1: Validate and parse the reqline statement
  const parsedReqline = validateReqline(reqlineStatement);
  
  // Step 2: Build the full URL with query parameters
  const fullUrl = buildFullUrl(parsedReqline.url, parsedReqline.query);
  
  // Step 3: Execute HTTP request with timing
  const startTimestamp = Date.now();
  const response = await httpRequest(requestConfig);
  const stopTimestamp = Date.now();
  
  // Step 4: Return formatted response
  return { request: {...}, response: {...} };
}
```

## Validation Service  

**Filename: /services/reqline/validate-reqline.js**

Implements strict syntax validation **without using regex** as required by the assessment:
- Validates basic structure and required elements (HTTP, URL)
- Parses segments by pipe delimiter with exact spacing validation
- Validates HTTP methods (GET/POST only), keywords (uppercase), and JSON formatting
- Provides specific error messages for each validation failure type

```javascript
function validateReqline(reqlineStatement) {
  // Basic structure validation
  if (!reqlineStatement || typeof reqlineStatement !== 'string') {
    throwAppError(ReqlineMessages.MISSING_REQLINE_STATEMENT, ERROR_CODE.INVLDDATA);
  }

  // Split by pipe delimiter with strict validation
  const segments = splitByPipeDelimiter(reqlineStatement);
  
  // Parse each segment and validate required segments
  const parsedSegments = parseSegments(segments);
  validateRequiredSegments(parsedSegments);
  
  return { method, url, headers, query, body };
}
```

## Utility Services

**Filename: /services/utils/build-full-url.js**

Shared utility function that builds complete URLs with query parameters using proper URL encoding via URLSearchParams.

```javascript
function buildFullUrl(baseUrl, queryParams) {
  if (!queryParams || Object.keys(queryParams).length === 0) {
    return baseUrl;
  }
  
  const queryString = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams)) {
    queryString.append(key, value);
  }
  
  const queryStr = queryString.toString();
  return queryStr ? baseUrl + (baseUrl.includes('?') ? '&' : '?') + queryStr : baseUrl;
}
```

---

# Error Handling

Errors are thrown using the `throwAppError` function from the `@app-core/errors` library with appropriate error codes:

- `ERROR_CODE.INVLDDATA` - For invalid request data (missing reqline parameter)
- `ERROR_CODE.VALIDATIONERR` - For validation errors (syntax, formatting, etc.)

Error messages are stored in `/messages/reqline.js`, categorized by resource as per template conventions.

## Sample Error Messages

- `"Missing required HTTP keyword"`
- `"Missing required URL keyword"`  
- `"Invalid HTTP method. Only GET and POST are supported"`
- `"HTTP method must be uppercase"`
- `"Invalid spacing around pipe delimiter"`
- `"Invalid JSON format in HEADERS section"`
- `"Invalid JSON format in QUERY section"`
- `"Invalid JSON format in BODY section"`
- `"Keywords must be uppercase"`
- `"Missing space after keyword"`
- `"Multiple spaces found where single space expected"`

---

# API Documentation

## Endpoint

**POST /** - Main ReqLine parsing endpoint

### Request Format

```json
{
  "reqline": "[REQLINE STATEMENT]"
}
```

### Success Response (HTTP 200)

```json
{
  "request": {
    "query": {"refid": 1920933},
    "body": {},
    "headers": {},
    "full_url": "https://dummyjson.com/quotes/3?refid=1920933"
  },
  "response": {
    "http_status": 200,
    "duration": 347,
    "request_start_timestamp": 1691234567890,
    "request_stop_timestamp": 1691234568237,
    "response_data": {
      "id": 3,
      "quote": "Thinking is the capital, Enterprise is the way, Hard Work is the solution.",
      "author": "Abdul Kalam"
    }
  }
}
```

### Error Response (HTTP 400)

```json
{
  "error": true,
  "message": "Specific reason for the error"
}
```

---

# Testing

The project includes comprehensive unit and integration tests using **Mocha** and **Chai**, following the Resilience17 template testing conventions.

## Test Structure

```
test/
├── endpoints/
│   └── reqline/
│       └── parse.test.js           # Endpoint integration tests
└── services/
    ├── reqline/
    │   ├── validate-reqline.test.js    # Validation unit tests  
    │   └── parse-reqline.test.js       # Service integration tests
    └── utils/
        └── build-full-url.test.js      # Utility function tests
```

## Test Coverage

### Unit Tests
- **Validation Service Tests** (`test/services/reqline/validate-reqline.test.js`)
  - Valid reqline statement parsing (5 test cases)
  - Missing required elements (4 test cases)  
  - Invalid HTTP methods (3 test cases)
  - Invalid spacing and formatting (5 test cases)
  - Invalid JSON formatting (4 test cases)
  - Invalid URL formats (3 test cases)
  - Unknown keywords (2 test cases)

- **URL Building Utility Tests** (`test/services/utils/build-full-url.test.js`)
  - Basic URL building (4 test cases)
  - Single query parameters (3 test cases)  
  - Multiple query parameters (2 test cases)
  - URLs with existing parameters (2 test cases)
  - Special characters and encoding (3 test cases)

- **Service Integration Tests** (`test/services/reqline/parse-reqline.test.js`)
  - Service structure and promise handling
  - Input validation integration

### Integration Tests
- **Endpoint Tests** (`test/endpoints/reqline/parse.test.js`)
  - Handler structure validation
  - Complete request/response flow testing

## Running Tests

```bash
# Run all tests using Mocha (as configured in template)
npm test

# The test command uses their template configuration:
# set USE_MOCK_MODEL=1 && mocha --recursive --require dotenv/config
```

---

# How to Start the Server

Follow these steps to run the application locally:

### 1. Install Dependencies

```bash
npm install
```

### 2. Register the ReqLine Endpoint  

The endpoint is already configured in `app.js`:

```javascript
const ENDPOINT_CONFIGS = [
  { path: './endpoints/reqline/' }
];
```

### 3. Environment Configuration

Copy `.env.example` to `.env` and configure if needed:

```bash
# SERVER
PORT=8811

# LOGGER  
PINO_LOG_LEVEL=info
SHOW_RAW_HEADERS=false
LOG_APP_REQUEST=true

# APPLICATION
NODE_ENV=development
CAN_LOG_ENDPOINT_INFORMATION=false
```

### 4. Start the Server

```bash
# Production mode  
npm start

# Or directly
node app.js
```

The server will be running at `http://localhost:3005` and ready to handle ReqLine parsing requests at the root endpoint `/`.

---

# Architecture Notes

This implementation follows the Resilience17 data flow pattern:

1. **Client Request**: POST request with reqline statement in JSON body
2. **Server Function**: `@app-core/server` handles the HTTP request using createServer  
3. **Endpoint Handler**: Validates input and delegates to the parsing service
4. **Service Function**: Orchestrates validation, URL building, and HTTP execution
5. **Third Party Request**: Executes actual HTTP calls via `@app-core/http-request`

## Key Implementation Features

- **No Regex Usage**: All parsing implemented using string manipulation methods
- **Comprehensive Validation**: Strict syntax checking with specific error messages
- **Proper Error Handling**: Uses framework's throwAppError with appropriate error codes
- **Clean Architecture**: Clear separation between validation, orchestration, and utilities  
- **Professional Testing**: Full test coverage using Mocha/Chai following template conventions
- **Complete Documentation**: Extensive JSDoc comments throughout codebase

## Parsing Implementation Details

The parser implements a multi-stage validation process:

1. **Basic Structure Validation**: Ensures reqline statement exists and is non-empty
2. **Pipe Delimiter Parsing**: Splits statement by `|` with exact spacing validation
3. **Segment Parsing**: Extracts keywords and values with uppercase validation
4. **Keyword Validation**: Validates HTTP methods, URL format, and JSON syntax
5. **Required Element Check**: Ensures HTTP and URL keywords are present

## Response Format

All responses follow the assessment specifications:
- **Duration**: Measured in milliseconds (no decimals)
- **Timestamps**: Unix timestamps in milliseconds
- **Error Handling**: Specific error messages for each validation failure
- **Data Structure**: Uses snake_case for response payloads as per template conventions

Built for **Resilience17 Labs Backend Assessment** - August 2025
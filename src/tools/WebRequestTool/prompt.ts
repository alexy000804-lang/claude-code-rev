export const WEB_REQUEST_TOOL_NAME = 'WebRequest'

export const DESCRIPTION = `
- Makes HTTP requests to specified URLs
- Supports GET, POST, PUT, DELETE, PATCH, HEAD methods
- Takes a URL, HTTP method, headers, and body as input
- Returns the response status, headers, and body
- Use this tool for API calls and general HTTP interactions

Usage notes:
  - The URL must be a fully-formed valid URL
  - HTTP URLs will be automatically upgraded to HTTPS
  - Request body should be a JSON string for POST/PUT/PATCH requests
  - Headers should be provided as a JSON object
  - Response body is limited to 1MB
  - Response time is limited to 60 seconds
  - This tool is read-only for GET/HEAD requests
  - POST/PUT/PATCH/DELETE may modify remote resources
  - IMPORTANT: Do NOT use this tool for authenticated endpoints unless you have explicit permission
`
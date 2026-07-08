export const WEB_DOWNLOAD_TOOL_NAME = 'WebDownload'

export const DESCRIPTION = `
- Downloads files from a specified URL to your local filesystem
- Takes a URL and an optional output path as input
- Supports downloading binary files (images, PDFs, archives, etc.) and text files
- Automatically infers file extension from the URL or Content-Type header
- Returns the local file path where the file was saved
- Use this tool when you need to download resources from the web

Usage notes:
  - The URL must be a fully-formed valid URL
  - HTTP URLs will be automatically upgraded to HTTPS
  - If no output path is specified, the file will be saved to the current working directory
  - File size is limited to 50MB
  - Downloads are cached for 15 minutes to avoid redundant downloads
  - For GitHub releases or assets, you may need to authenticate
  - Large downloads may take some time - be patient
`
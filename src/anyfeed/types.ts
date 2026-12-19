/**
 * Types for anyfeed Dynamic API
 * @see https://github.com/anyfeed-dev/anyfeed/blob/master/docs/index.mdx#request-a-module-by-id
 */

// ===== Request Types =====

/** Module source configuration */
export type ModuleSource = {
  type: 'module';
  /** Module ID, corresponds to /_/modules returned id */
  id: string;
  /** Parameters passed to the module */
  params?: Record<string, unknown>;
};

/** Output configuration */
export type OutputConfig = {
  /** Limit the number of returned items */
  limit?: number;
};

/** Dynamic API request body */
export type DynamicRequest = {
  /** Data source configuration */
  source: ModuleSource;
  /** Optional: output configuration */
  output?: OutputConfig;
};

// ===== Response Types (JSON Feed) =====

/** JSON Feed Author */
export type JSONFeedAuthor = {
  name?: string;
  url?: string;
  avatar?: string;
};

/** JSON Feed Attachment */
export type JSONFeedAttachment = {
  url: string;
  mime_type: string;
  title?: string;
  size_in_bytes?: number;
  duration_in_seconds?: number;
};

/** JSON Feed Item */
export type JSONFeedItem = {
  id: string;
  url?: string;
  external_url?: string;
  title?: string;
  content_html?: string;
  content_text?: string;
  summary?: string;
  image?: string;
  banner_image?: string;
  date_published?: string;
  date_modified?: string;
  authors?: Array<JSONFeedAuthor>;
  tags?: Array<string>;
  language?: string;
  attachments?: Array<JSONFeedAttachment>;
};

/** JSON Feed response format */
export type JSONFeed = {
  version: string;
  title: string;
  home_page_url?: string;
  feed_url?: string;
  description?: string;
  user_comment?: string;
  next_url?: string;
  icon?: string;
  favicon?: string;
  authors?: Array<JSONFeedAuthor>;
  language?: string;
  expired?: boolean;
  hubs?: Array<{ type: string; url: string }>;
  items: Array<JSONFeedItem>;
};

// ===== Error Types =====

/** API error response */
export type AnyfeedError = {
  error: string;
  message: string;
  path?: string;
};

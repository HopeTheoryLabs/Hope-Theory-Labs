import { handleChatPost } from '../src/lib/api/handlers.js';
import { createVercelPostHandler } from '../src/lib/api/vercelAdapter.js';

export default createVercelPostHandler({
  service: 'chat',
  handlePost: handleChatPost,
});

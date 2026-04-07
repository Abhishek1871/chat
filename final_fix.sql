-- 1. Ensure columns are current
ALTER TABLE messages ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'text';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_url TEXT; 

-- 2. Refined trigger function with explicit fields
CREATE OR REPLACE FUNCTION notify_chat_message()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM realtime.publish(
    'chat:global',
    'new_message',
    jsonb_build_object(
      'id', NEW.id,
      'user_email', NEW.user_email,
      'user_name', COALESCE(NEW.user_name, NEW.user_email),
      'user_avatar', NEW.user_avatar,
      'content', NEW.content,
      'type', COALESCE(NEW.type, 'text'),
      'file_url', NEW.file_url,
      'file_name', NEW.file_name,
      'created_at', NEW.created_at
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Re-attach trigger
DROP TRIGGER IF EXISTS chat_message_insert ON messages;
CREATE TRIGGER chat_message_insert
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_chat_message();

-- 4. Enable channel for everyone
INSERT INTO realtime.channels (pattern, description, enabled) 
VALUES ('chat:global', 'Global chat room', true)
ON CONFLICT (pattern) DO UPDATE SET enabled = true;

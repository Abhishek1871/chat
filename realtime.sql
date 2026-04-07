ALTER TABLE realtime.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_select_channels" ON realtime.channels;
CREATE POLICY "public_select_channels" ON realtime.channels FOR SELECT USING (true);
DROP POLICY IF EXISTS "public_insert_messages" ON realtime.messages;
CREATE POLICY "public_insert_messages" ON realtime.messages FOR INSERT WITH CHECK (true);

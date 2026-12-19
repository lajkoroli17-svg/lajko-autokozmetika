#!/bin/sh
pkill -f next-server; pkill -f "next start"; sleep 1
SITE_URL=http://localhost:3000 ADMIN_NOTIFY_EMAIL=owner@lajko.test nohup npx next start -p 3000 > /tmp/server.log 2>&1 &
sleep 5

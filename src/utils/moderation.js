const BLOCKLIST=[/sexual/i,/abuse/i,/rape/i,/incest/i,/molest/i]
export function isTopicAllowed(topic=''){ return !BLOCKLIST.some(re=>re.test(topic)) }

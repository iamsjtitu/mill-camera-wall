// Smart TV browsers (LG, Samsung) can play only one video at a time.
export const isTv = /web0s|webos|smart-?tv|tizen|hbbtv|netcast/i.test(navigator.userAgent);

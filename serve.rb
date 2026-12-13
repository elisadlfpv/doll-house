# Tiny local web server for public/. Only reachable from this computer.
require 'webrick'
mime = WEBrick::HTTPUtils::DefaultMimeTypes.merge('js' => 'text/javascript', 'woff2' => 'font/woff2')
s = WEBrick::HTTPServer.new(BindAddress: '127.0.0.1', Port: 5173, DocumentRoot: File.join(__dir__, 'public'), MimeTypes: mime, AccessLog: [],
  RequestCallback: ->(_q, r) { r['Cache-Control'] = 'no-cache' })
trap('INT') { s.shutdown }
trap('TERM') { s.shutdown }
s.start

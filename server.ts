import 'zone.js/node';

import { APP_BASE_HREF } from '@angular/common';
import { ngExpressEngine } from '@nguniversal/express-engine';
import * as express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppServerModule } from './src/main.server';
// const httpRequest = require("request");

// The Express app is exported so that it can be used by serverless Functions.
export function app(): express.Express {
  const server = express();
  const distFolder = join(process.cwd(), 'dist/createjustice/browser');
  const indexHtml = existsSync(join(distFolder, 'index.original.html')) ? 'index.original.html' : 'index';

  // Our Universal express-engine (found @ https://github.com/angular/universal/tree/main/modules/express-engine)
  server.engine('html', ngExpressEngine({
    bootstrap: AppServerModule
  }));

  server.set('view engine', 'html');
  server.set('views', distFolder);

  // Example Express Rest API endpoints
  // server.get('/api/**', (req, res) => { });
  // Serve static files from /browser
  server.get('*.*', express.static(distFolder, {
    maxAge: '1y'
  }));


  // server.get('/home', (req, res) => {
  //   res.render('index', { req, res }, (err, html) => {
  //     console.log(">>>>>>>>>>>>>>>>>>>>>>>>Request Origin<<<<<<<<<<<<<<<");
  //     console.log(req.query);
  //     console.log(">>>>>>>>>>>>>>>>>>>>>>>>Response<<<<<<<<<<<<<<<");
  //     console.log(res.req.originalUrl);
  //     if (html) {

  //       console.log(">>>>>>>>>>>>>>>>>>>>>>>>HTML<<<<<<<<<<<<<<<");
  //       //console.log(html);
  //       // This is where you get hold of HTML which "is about to be rendered"

  //       // after some conditional checks make a HTTP call
  //       let url = 'https://6op50ujgu6.execute-api.us-east-1.amazonaws.com/dev/qrcode/6b2f8dfc-0950-4879-a21c-748d0474198c/dashboard/info';

  //       // httpRequest.get(url, (error: any, response: any, body: any) => {
  //       //   if (error) {
  //       //     return console.log(error);
  //       //   }
  //       //   const respBody = JSON.parse(body);
  //       //   if (respBody) {
  //       //     html = html.replace(/\$TITLE/g, respBody.title);
  //       //     html = html.replace(/\$DESCRIPTION/g, respBody.description);
  //       //     html = html.replace(/\$OG_META_KEYWORDS/g, respBody.metaKeywords);
  //       //     html = html.replace(/\$OG_META_DESCRIPTION/g, respBody.metaDescription);
  //       //     html = html.replace(/\$OG_DESCRIPTION/g, respBody.ogDescription);
  //       //     html = html.replace(/\$OG_TITLE/g, respBody.ogTitle);
  //       //     html = html.replace(/\$OG_IMAGE/g, respBody.img);
  //       //     html = html.replace(/\$OG_SITE/g, respBody.ogSite);
  //       //   }
  //       //   res.send(html);
  //       // });

  //       res.render(indexHtml, { req, providers: [{ provide: APP_BASE_HREF, useValue: req.baseUrl }] });
  //     }
  //   });
  // });
  // All regular routes use the Universal engine
  server.get('*', (req, res) => {
    // console.log("REQ***", req);
    // console.log("RES***", res);
    res.render(indexHtml, { req, providers: [{ provide: APP_BASE_HREF, useValue: req.baseUrl }] });
  });

  return server;
}

function run(): void {
  const port = process.env['PORT'] || 4000;

  // Start up the Node server
  const server = app();
  server.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

// Webpack will replace 'require' with '__webpack_require__'
// '__non_webpack_require__' is a proxy to Node 'require'
// The below code is to ensure that the server is run only when not requiring the bundle.
declare const __non_webpack_require__: NodeRequire;
const mainModule = __non_webpack_require__.main;
const moduleFilename = mainModule && mainModule.filename || '';
if (moduleFilename === __filename || moduleFilename.includes('iisnode')) {
  run();
}

export * from './src/main.server';

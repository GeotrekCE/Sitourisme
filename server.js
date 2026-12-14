'use strict';

const fs = require('node:fs');
const https = require('node:https');
const config = require('./config/config');
const { connect } = require('./config/lib/mongoose');
const { init } = require('./config/lib/express');

async function start() {
  const connection = await connect();
  const app = init(connection);
  const server = config.secure
    ? https.createServer(
      {
        key: fs.readFileSync('./config/sslcerts/key.pem'),
        cert: fs.readFileSync('./config/sslcerts/cert.pem')
      },
      app
    )
    : require('node:http').createServer(app);

  server.on('error', error => {
    console.error('Impossible de démarrer Sitourisme', error.message);
    process.exitCode = 1;
    void connection.close();
  });
  server.listen(config.port, () => {
    console.log(`Sitourisme écoute sur le port ${server.address().port} (${process.env.NODE_ENV})`);
  });

  const close = () => {
    server.close(() => {
      connection.close().catch(error => {
        console.error('Erreur à la fermeture de MongoDB', error.message);
        process.exitCode = 1;
      });
    });
  };
  process.once('SIGTERM', close);
  process.once('SIGINT', close);
}

start().catch(error => {
  console.error('Impossible de démarrer Sitourisme', error.message);
  process.exitCode = 1;
  void require('mongoose').disconnect();
});

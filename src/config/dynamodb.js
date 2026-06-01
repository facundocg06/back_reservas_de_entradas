const AWS = require('aws-sdk');
const logger = require('../utils/logger');

const config = {
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
};

// En desarrollo se puede apuntar a DynamoDB Local
if (process.env.NODE_ENV === 'development' && process.env.DYNAMODB_ENDPOINT) {
  config.endpoint = process.env.DYNAMODB_ENDPOINT;
}

AWS.config.update(config);

const dynamoDB = new AWS.DynamoDB.DocumentClient();
const dynamoDBRaw = new AWS.DynamoDB();

/**
 * Crea las tablas necesarias si no existen (útil para entorno local/dev)
 */
const initTables = async () => {
  if (process.env.NODE_ENV !== 'development') return;

  const tables = [
    {
      TableName: process.env.DYNAMODB_TABLE_CLIENTES || 'cinema_clientes',
      KeySchema: [{ AttributeName: 'clienteId', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'clienteId', AttributeType: 'S' }],
      BillingMode: 'PAY_PER_REQUEST',
    },
    {
      TableName: process.env.DYNAMODB_TABLE_RESERVAS || 'cinema_reservas',
      KeySchema: [{ AttributeName: 'reservaId', KeyType: 'HASH' }],
      AttributeDefinitions: [
        { AttributeName: 'reservaId', AttributeType: 'S' },
        { AttributeName: 'clienteId', AttributeType: 'S' },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: 'clienteId-index',
          KeySchema: [{ AttributeName: 'clienteId', KeyType: 'HASH' }],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
      BillingMode: 'PAY_PER_REQUEST',
    },
    {
      TableName: process.env.DYNAMODB_TABLE_ENTRADAS || 'cinema_entradas',
      KeySchema: [{ AttributeName: 'entradaId', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'entradaId', AttributeType: 'S' }],
      BillingMode: 'PAY_PER_REQUEST',
    },
    {
      TableName: process.env.DYNAMODB_TABLE_PAGOS || 'cinema_pagos',
      KeySchema: [{ AttributeName: 'pagoId', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'pagoId', AttributeType: 'S' }],
      BillingMode: 'PAY_PER_REQUEST',
    },
  ];

  for (const tableParams of tables) {
    try {
      await dynamoDBRaw.createTable(tableParams).promise();
      logger.info(`✅ Tabla creada: ${tableParams.TableName}`);
    } catch (error) {
      if (error.code === 'ResourceInUseException') {
        logger.info(`ℹ️  Tabla ya existe: ${tableParams.TableName}`);
      } else {
        logger.error(`❌ Error creando tabla ${tableParams.TableName}:`, error.message);
      }
    }
  }
};

module.exports = { dynamoDB, dynamoDBRaw, initTables };

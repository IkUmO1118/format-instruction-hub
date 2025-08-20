import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from '../entities/saas/User';
import { LlmModel } from '../entities/saas/LlmModel';
import { Prompt } from '../entities/saas/Prompt';
import { BenchmarkDataset } from '../entities/saas/BenchmarkDataset';
import { Organization } from '../entities/saas/Organization';
import { Export } from '../entities/saas/Export';
import { Config } from '../entities/saas/Config';
import { Evaluation } from '../entities/saas/Evaluation';
import { StandaloneUser } from '../entities/standalone/User';
import { StandaloneLlmModel } from '../entities/standalone/LlmModel';
import { StandalonePrompt } from '../entities/standalone/Prompt';
import { StandaloneBenchmarkDataset } from '../entities/standalone/BenchmarkDataset';
import { StandaloneEvaluation } from '../entities/standalone/Evaluation';
import { StandaloneConfig } from '../entities/standalone/Config';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

async function testConnection(mode: 'saas' | 'standalone') {
  console.log(
    `${colors.blue}============================================${colors.reset}`
  );
  console.log(
    `${colors.blue}Testing ${mode.toUpperCase()} Mode Connection${colors.reset}`
  );
  console.log(
    `${colors.blue}============================================${colors.reset}\n`
  );

  let dataSource: DataSource;

  try {
    // データソースの設定
    const dbConfig =
      mode === 'saas'
        ? {
            type: 'postgres' as const,
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432'),
            username: process.env.DB_USERNAME || 'ikumo1118',
            password: process.env.DB_PASSWORD || 'Ikumo_22818902!',
            database: process.env.DB_NAME || 'format_instruction_hub_db',
            entities: [
              User,
              LlmModel,
              Prompt,
              BenchmarkDataset,
              Organization,
              Evaluation,
              Export,
              Config,
            ],
            synchronize: true,
            logging: true,
          }
        : {
            type: 'sqlite' as const,
            database: process.env.SQLITE_PATH || './data/standalone.db',
            entities: [
              StandaloneUser,
              StandaloneLlmModel,
              StandaloneBenchmarkDataset,
              StandalonePrompt,
              StandaloneEvaluation,
              StandaloneConfig,
            ],
            synchronize: true,
            logging: true,
          };

    dataSource = new DataSource(dbConfig);

    // 接続テスト
    console.log(`${colors.yellow}Attempting to connect...${colors.reset}`);
    await dataSource.initialize();
    console.log(
      `${colors.green}✓ Connection established successfully${colors.reset}`
    );

    // テーブル存在確認
    console.log(`\n${colors.yellow}Checking tables...${colors.reset}`);
    const queryRunner = dataSource.createQueryRunner();

    if (mode === 'saas') {
      const tables = await queryRunner.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
      `);
      console.log(
        `${colors.green}✓ Found ${tables.length} tables${colors.reset}`
      );
      tables.forEach((table: any) => {
        console.log(`  - ${table.table_name}`);
      });
    } else {
      const tables = await queryRunner.query(`
        SELECT name FROM sqlite_master 
        WHERE type='table'
      `);
      console.log(
        `${colors.green}✓ Found ${tables.length} tables${colors.reset}`
      );
      tables.forEach((table: any) => {
        console.log(`  - ${table.name}`);
      });
    }

    // CRUD操作テスト
    console.log(`\n${colors.yellow}Testing CRUD operations...${colors.reset}`);

    // Create
    if (mode === 'saas') {
      const userRepo = dataSource.getRepository(User);
      const testUser = userRepo.create({
        username: 'Test User',
        email: `test_${Date.now()}@example.com`,
        role: 'user',
      });
      await userRepo.save(testUser);
      console.log(
        `${colors.green}✓ CREATE: User created with ID: ${testUser.id}${colors.reset}`
      );

      // Read
      const foundUser = await userRepo.findOne({ where: { id: testUser.id } });
      console.log(
        `${colors.green}✓ READ: User found: ${foundUser?.username}${colors.reset}`
      );

      // Update
      await userRepo.update(testUser.id, { username: 'Updated User' });
      console.log(
        `${colors.green}✓ UPDATE: User updated successfully${colors.reset}`
      );

      // Delete
      await userRepo.delete(testUser.id);
      console.log(
        `${colors.green}✓ DELETE: User deleted successfully${colors.reset}`
      );
    } else {
      const userRepo = dataSource.getRepository(StandaloneUser);
      const testUser = userRepo.create({
        username: 'Test User',
        role: 'user',
      });
      await userRepo.save(testUser);
      console.log(
        `${colors.green}✓ CREATE: User created with ID: ${testUser.id}${colors.reset}`
      );

      // Read
      const foundUser = await userRepo.findOne({ where: { id: testUser.id } });
      console.log(
        `${colors.green}✓ READ: User found: ${foundUser?.username}${colors.reset}`
      );

      // Update
      await userRepo.update(testUser.id, { username: 'Updated User' });
      console.log(
        `${colors.green}✓ UPDATE: User updated successfully${colors.reset}`
      );

      // Delete
      await userRepo.delete(testUser.id);
      console.log(
        `${colors.green}✓ DELETE: User deleted successfully${colors.reset}`
      );
    }

    // 接続情報の表示
    console.log(`\n${colors.blue}Connection Details:${colors.reset}`);
    if (mode === 'saas') {
      console.log(`  Database Type: PostgreSQL`);
      console.log(`  Host: ${dbConfig.host}`);
      console.log(`  Port: ${dbConfig.port}`);
      console.log(`  Database: ${dbConfig.database}`);
    } else {
      console.log(`  Database Type: SQLite`);
      console.log(`  Path: ${dbConfig.database}`);
    }

    await dataSource.destroy();
    console.log(
      `\n${colors.green}✓ Connection closed successfully${colors.reset}`
    );

    return true;
  } catch (error) {
    console.error(`${colors.red}✗ Connection failed:${colors.reset}`, error);
    return false;
  }
}

async function runAllTests() {
  console.log(
    `${colors.blue}Starting Database Connection Tests${colors.reset}\n`
  );

  // SaaS版テスト
  const saasResult = await testConnection('saas');

  console.log('\n');

  // スタンドアロン版テスト
  const standaloneResult = await testConnection('standalone');

  // 結果サマリー
  console.log(
    `\n${colors.blue}============================================${colors.reset}`
  );
  console.log(`${colors.blue}Test Results Summary${colors.reset}`);
  console.log(
    `${colors.blue}============================================${colors.reset}`
  );
  console.log(
    `SaaS Mode (PostgreSQL): ${
      saasResult ? colors.green + 'PASSED' : colors.red + 'FAILED'
    }${colors.reset}`
  );
  console.log(
    `Standalone Mode (SQLite): ${
      standaloneResult ? colors.green + 'PASSED' : colors.red + 'FAILED'
    }${colors.reset}`
  );

  process.exit(saasResult && standaloneResult ? 0 : 1);
}

// スクリプト実行
if (require.main === module) {
  runAllTests().catch(console.error);
}

export { testConnection, runAllTests };

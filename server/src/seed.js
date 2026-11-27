/**
 * seed.js — Seed the trainer account and default batches.
 *
 * Usage:
 *   node src/seed.js
 *   npm run seed
 */

import dns from 'node:dns';
if (process.platform === 'win32' || process.env.CUSTOM_DNS === 'true') {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
  } catch (e) {}
}

import env from './config/env.js';
import connectDB from './config/db.js';
import mongoose from 'mongoose';
import User from './models/User.js';
import Batch from './models/Batch.js';

const BATCH_NAMES = ['B-26', 'B-27', 'B-28', 'B-29', 'B-30', 'B-31'];

async function seed() {
  await connectDB();

  // ── 1. Seed Trainers ─────────────────────────────────────────────
  const trainersToSeed = [];
  if (env.TRAINER_EMAIL && env.TRAINER_PASSWORD) {
    trainersToSeed.push({
      firstName: env.TRAINER_FIRST_NAME || 'Shubham',
      lastName: env.TRAINER_LAST_NAME || 'Gayke',
      email: env.TRAINER_EMAIL.toLowerCase(),
      password: env.TRAINER_PASSWORD,
      role: 'trainer',
      allowedCategories: undefined, // full access to all lecture categories
      canUploadNotes: true,
    });
  }

  const secondaryPass = process.env.SECONDARY_TRAINER_PASSWORD;
  if (secondaryPass) {
    trainersToSeed.push(
      {
        firstName: 'Shrikant',
        lastName: 'Somwanshi',
        email: 'shrikant.somwanshi@mentoresolution.com',
        password: secondaryPass,
        role: 'trainer',
        allowedCategories: ['Linux Lectures', 'AWS Lectures'],
        canUploadNotes: true,
      },
      {
        firstName: 'Suraj',
        lastName: 'Bele',
        email: 'suraj.bele@mentoresolution.com',
        password: secondaryPass,
        role: 'trainer',
        allowedCategories: ['DevOps Lectures'],
        canUploadNotes: true,
      }
    );
  }

  let primaryTrainer = null;

  for (const t of trainersToSeed) {
    const passwordHash = await User.hashPassword(t.password);
    const trainerDoc = await User.findOneAndUpdate(
      { email: t.email },
      {
        $setOnInsert: {
          firstName: t.firstName,
          lastName: t.lastName,
          email: t.email,
          passwordHash,
          role: t.role,
          allowedCategories: t.allowedCategories,
          canUploadNotes: t.canUploadNotes,
          twoFactorEnabled: false,
          twoFactorSecret: null,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    if (!primaryTrainer) primaryTrainer = trainerDoc;
    console.log(
      `✅ Trainer ensured: ${trainerDoc.firstName} ${trainerDoc.lastName} (${trainerDoc.email}) [Categories: ${
        trainerDoc.allowedCategories?.join(', ') || 'ALL'
      }, Notes: ${trainerDoc.canUploadNotes}]`
    );
  }

  if (!primaryTrainer) {
    primaryTrainer = await User.findOne({ role: 'trainer' }).sort({ createdAt: 1 });
  }

  if (!primaryTrainer) {
    console.warn('⚠️  No trainer found and TRAINER_EMAIL/TRAINER_PASSWORD not set. Skipping batch seed.');
  } else {
    // ── 2. Seed Batches ────────────────────────────────────────────
    for (const name of BATCH_NAMES) {
      const batch = await Batch.findOneAndUpdate(
        { name },
        { $setOnInsert: { name, trainer: primaryTrainer._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(`  📦 Batch ensured: ${batch.name}`);
    }
  }

  console.log('\n🌱 Seeding complete.');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});

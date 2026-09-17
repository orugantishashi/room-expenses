const Expense = require('../models/Expense');
const Category = require('../models/Category');
const Budget = require('../models/Budget');
const Reminder = require('../models/Reminder');
const User = require('../models/User');
const Room = require('../models/Room');

const defaultCategories = [
  'Rent', 'Groceries', 'Electricity', 'Water', 'Internet/Wi-Fi',
  'Food', 'Weekend Chill', 'Travel', 'Shopping', 'Medicine', 'Household', 'Other'
];

const seedRoomInitialData = async (roomId, roomMembers) => {
  try {
    // Ensure default categories exist for the room (for selection dropdown)
    for (const catName of defaultCategories) {
      await Category.findOneAndUpdate(
        { name: catName, roomId },
        { name: catName, roomId },
        { upsert: true }
      );
    }
  } catch (err) {
    console.error('Error ensuring room categories:', err.message);
  }
};


const ensureDefaultProfilesAndRoom = async () => {
  try {
    const profileConfigs = [
      { name: 'Babullu', email: 'babullu@flat.com' },
      { name: 'Pandu', email: 'pandu@flat.com' },
      { name: 'Nissy', email: 'nissy@flat.com' }
    ];

    const users = [];
    for (const p of profileConfigs) {
      let u = await User.findOne({ email: p.email });
      if (!u) {
        u = await User.create({
          name: p.name,
          email: p.email,
          password: 'password123'
        });
      }
      users.push(u);
    }

    // Find or create shared room
    let room = await Room.findOne({ roomCode: 'BPN302' });
    if (!room) {
      room = await Room.findOne({ roomName: 'Flat Expenses (Babullu, Pandu & Nissy)' });
    }

    if (!room) {
      room = await Room.create({
        roomName: 'Flat Expenses (Babullu, Pandu & Nissy)',
        roomCode: 'BPN302',
        members: users.map(u => u._id),
        createdBy: users[0]._id
      });
    } else {
      // Ensure all 3 users are in members list
      const memberIds = room.members.map(m => m.toString());
      users.forEach(u => {
        if (!memberIds.includes(u._id.toString())) {
          room.members.push(u._id);
        }
      });
      await room.save();
    }

    // Link room to all 3 users
    for (const u of users) {
      if (!u.roomId || u.roomId.toString() !== room._id.toString()) {
        u.roomId = room._id;
        await u.save();
      }
    }

    // Seed sample room data
    await seedRoomInitialData(room._id, users);

    return { users, room };
  } catch (err) {
    console.error('Error ensuring default profiles and room:', err.message);
    return null;
  }
};

module.exports = { seedRoomInitialData, ensureDefaultProfilesAndRoom, defaultCategories };


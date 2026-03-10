import type { User } from '../../../types';

const MOCK_USERS: User[] = [
    {
        id: '1',
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'ADMIN',
        avatar: 'https://ui-avatars.com/api/?name=Admin+User',
    },
    {
        id: '2',
        name: 'Site Engineer',
        email: 'engineer@example.com',
        role: 'ENGINEER',
        avatar: 'https://ui-avatars.com/api/?name=Site+Engineer',
    },
    {
        id: '3',
        name: 'Overseer',
        email: 'overseer@example.com',
        role: 'OVERSEER',
        avatar: 'https://ui-avatars.com/api/?name=Overseer',
    },
    {
        id: '4',
        name: 'Inventory Head',
        email: 'inventory@example.com',
        role: 'INVENTORY',
        avatar: 'https://ui-avatars.com/api/?name=Inventory+Head',
    },
    {
        id: '5',
        name: 'Finance Lead',
        email: 'finance@example.com',
        role: 'FINANCE',
        avatar: 'https://ui-avatars.com/api/?name=Finance+Lead',
    },
    {
        id: '6',
        name: 'CEO',
        email: 'ceo@example.com',
        role: 'CEO',
        avatar: 'https://ui-avatars.com/api/?name=CEO',
    },
];

export const login = async (email: string): Promise<User> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    const user = MOCK_USERS.find((u) => u.email === email);
    if (!user) {
        throw new Error('Invalid credentials');
    }
    return user;
};

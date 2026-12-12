/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import * as route from '@/app/api/auth/change-password/route';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { __resetAllRateLimits } from '@/lib/rate-limit';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('@/lib/api-helpers', () => ({
  withAuth: (handler: any) => handler,
}));

jest.mock('@/lib/error-logger', () => ({
  logApiError: jest.fn(),
}));

type TestHandler = (request: NextRequest, user: any) => Promise<Response>;
const postHandler = route.POST as unknown as TestHandler;

const user = { userId: 'u1', username: 'student', role: 'STUDENT', teacherId: 't1' };

function req(body: unknown) {
  return new NextRequest('http://localhost:3000/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/auth/change-password', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    __resetAllRateLimits();
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      password: await hashPassword('OldPass123'),
    });
  });

  test('changes the password when the current one is right', async () => {
    const res = await postHandler(req({ currentPassword: 'OldPass123', newPassword: 'NewPass456' }), user);
    expect(res.status).toBe(200);
    expect(prisma.user.update).toHaveBeenCalledTimes(1);
    const data = (prisma.user.update as jest.Mock).mock.calls[0][0].data;
    expect(data.password).not.toBe('NewPass456');
  });

  test('rejects a wrong current password', async () => {
    const res = await postHandler(req({ currentPassword: 'Wrong123', newPassword: 'NewPass456' }), user);
    expect(res.status).toBe(400);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  test('rejects a weak new password', async () => {
    const res = await postHandler(req({ currentPassword: 'OldPass123', newPassword: 'weak' }), user);
    expect(res.status).toBe(400);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

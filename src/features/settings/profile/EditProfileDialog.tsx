'use client';

import type { AuthSession } from '@/lib/auth';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Separator,
} from '@/shared/components/ui';
import { useState } from 'react';
import { AvatarPicker } from './AvatarPicker';
import { EditProfileForm } from './EditProfileForm';

export function EditProfileDialog({ user }: { user: AuthSession['user'] }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant={'outline'}>Edit Profile</Button>}
      />
      <DialogContent className='sm:max-w-125'>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>

        <div className='flex justify-center py-4'>
          <AvatarPicker
            name={user.name}
            image={user.image as string | undefined}
          />
        </div>

        <Separator />

        <EditProfileForm user={user} />
      </DialogContent>
    </Dialog>
  );
}

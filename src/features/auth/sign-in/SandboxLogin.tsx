'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui';
import { ROUTES } from '@/shared/constants';
import { ChevronDown, Loader, Lock, Shield, UserCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import {
  signInAsSandboxAdmin,
  signInAsSandboxModerator,
} from './sandbox-sign-in-action';

const SANDBOX_ACTIONS = {
  admin: signInAsSandboxAdmin,
  moderator: signInAsSandboxModerator,
} as const;

type SandboxRole = keyof typeof SANDBOX_ACTIONS;

const SANDBOX_ROLES = Object.keys(SANDBOX_ACTIONS) as SandboxRole[];

const ROLE_ICONS = {
  admin: Shield,
  moderator: UserCheck,
} as const satisfies Record<SandboxRole, typeof Shield>;

export function SandboxSignIn() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSignIn = (role: SandboxRole) => {
    startTransition(async () => {
      const result = await SANDBOX_ACTIONS[role]();

      if (result.type === 'success') {
        toast.success(`Signed in as ${role} successfully!`);
        router.replace(ROUTES.home.href);
        return;
      }

      toast.error(`Failed to sign in as ${role}. Please try again.`);
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button type='button' variant='secondary' disabled={isPending}>
            {isPending ? (
              <Loader className='size-4 animate-spin' />
            ) : (
              <Lock className='size-4' />
            )}
            <span>Sandbox Sign In</span>
            <ChevronDown className='text-muted-foreground size-3.5' />
          </Button>
        }
      />
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sign In As</DropdownMenuLabel>
          <DropdownMenuSeparator />

          {SANDBOX_ROLES.map(role => {
            const Icon = ROLE_ICONS[role];

            return (
              <DropdownMenuItem
                key={role}
                disabled={isPending}
                onClick={() => handleSignIn(role)}
              >
                <Icon className='text-muted-foreground size-4' />
                <span className='capitalize'>{role}</span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

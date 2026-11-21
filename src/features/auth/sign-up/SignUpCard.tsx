import { CardLayout } from '@/shared/components';
import { SignUpForm } from './SignUpForm';

export function SignUpCard() {
  return (
    <CardLayout
      title='Sign Up'
      description='Create a new account by filling in the details below.'
    >
      <SignUpForm />
    </CardLayout>
  );
}

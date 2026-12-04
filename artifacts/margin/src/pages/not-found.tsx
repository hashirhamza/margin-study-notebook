import { Link } from 'wouter';
import { Empty } from '@/components/bits';

export default function NotFound() {
  return <Empty title="This page is not in the notebook" body="The address does not match any page in Margin." action={<Link href="/" className="btn btn-primary">Back to notebook</Link>} />;
}

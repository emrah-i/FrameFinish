import type { CommunityRoute } from '../shared/service-areas';
import Home from './Home';

export default function Community(props: { community: CommunityRoute }) {
  return <Home location={props.community.label} />;
}

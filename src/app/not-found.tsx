import SiteLayout from './(site)/layout';
import NotFound from './(site)/not-found';

/** An address no page answers. It is outside the (site) group, so it brings the bar itself. */
export default function UnknownAddress() { return <SiteLayout><NotFound/></SiteLayout>; }

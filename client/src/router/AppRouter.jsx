import { Route, Routes } from 'react-router-dom';
import Forgot from '../screens/auth/Forgot';
import Join from '../screens/auth/Join';
import Reset from '../screens/auth/Reset';
import SignIn from '../screens/auth/SignIn';
import BookingManager from '../screens/control/BookingManager';
import CheckinManager from '../screens/control/CheckinManager';
import ControlOverview from '../screens/control/ControlOverview';
import Insights from '../screens/control/Insights';
import OrderManager from '../screens/control/OrderManager';
import PeopleManager from '../screens/control/PeopleManager';
import Preferences from '../screens/control/Preferences';
import ShowDetail from '../screens/control/ShowDetail';
import ShowEditor from '../screens/control/ShowEditor';
import ShowManager from '../screens/control/ShowManager';
import ShowWizard from '../screens/control/ShowWizard';
import TagManager from '../screens/control/TagManager';
import TicketManager from '../screens/control/TicketManager';
import VenueManager from '../screens/control/VenueManager';
import CrewAccount from '../screens/crew/CrewAccount';
import CrewCheckin from '../screens/crew/CrewCheckin';
import CrewGuests from '../screens/crew/CrewGuests';
import CrewOverview from '../screens/crew/CrewOverview';
import CrewShowDetail from '../screens/crew/CrewShowDetail';
import CrewShows from '../screens/crew/CrewShows';
import MyAccount from '../screens/my/MyAccount';
import MyAlerts from '../screens/my/MyAlerts';
import MyHome from '../screens/my/MyHome';
import MyOrders from '../screens/my/MyOrders';
import MyPasses from '../screens/my/MyPasses';
import Checkout from '../screens/public/Checkout';
import Denied from '../screens/public/Denied';
import Explore from '../screens/public/Explore';
import Landing from '../screens/public/Landing';
import Missing from '../screens/public/Missing';
import OrganizerPage from '../screens/public/OrganizerPage';
import ShowPage from '../screens/public/ShowPage';
import { Guard, GuestOnly } from './Guard';

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/show/:id" element={<ShowPage />} />
      <Route path="/organizer/:slug" element={<OrganizerPage />} />
      <Route path="/denied" element={<Denied />} />
      <Route path="/missing" element={<Missing />} />

      {/* Checkout (guest only) */}
      <Route
        path="/checkout/:showId"
        element={
          <Guard allowedRoles={['guest']}>
            <Checkout />
          </Guard>
        }
      />

      {/* Auth (signed-out only) */}
      <Route
        path="/signin"
        element={
          <GuestOnly>
            <SignIn />
          </GuestOnly>
        }
      />
      <Route
        path="/join"
        element={
          <GuestOnly>
            <Join />
          </GuestOnly>
        }
      />
      <Route
        path="/forgot"
        element={
          <GuestOnly>
            <Forgot />
          </GuestOnly>
        }
      />
      <Route
        path="/reset"
        element={
          <GuestOnly>
            <Reset />
          </GuestOnly>
        }
      />

      {/* Guest (/my/*) */}
      <Route
        path="/my/home"
        element={
          <Guard allowedRoles={['guest']}>
            <MyHome />
          </Guard>
        }
      />
      <Route
        path="/my/passes"
        element={
          <Guard allowedRoles={['guest']}>
            <MyPasses />
          </Guard>
        }
      />
      <Route
        path="/my/orders"
        element={
          <Guard allowedRoles={['guest']}>
            <MyOrders />
          </Guard>
        }
      />
      <Route
        path="/my/alerts"
        element={
          <Guard allowedRoles={['guest']}>
            <MyAlerts />
          </Guard>
        }
      />
      <Route
        path="/my/account"
        element={
          <Guard allowedRoles={['guest']}>
            <MyAccount />
          </Guard>
        }
      />

      {/* Control Room (/control/* — admin) */}
      <Route
        path="/control/overview"
        element={
          <Guard allowedRoles={['admin']}>
            <ControlOverview />
          </Guard>
        }
      />
      <Route
        path="/control/shows"
        element={
          <Guard allowedRoles={['admin']}>
            <ShowManager />
          </Guard>
        }
      />
      <Route
        path="/control/shows/new"
        element={
          <Guard allowedRoles={['admin']}>
            <ShowWizard />
          </Guard>
        }
      />
      <Route
        path="/control/shows/:id"
        element={
          <Guard allowedRoles={['admin']}>
            <ShowDetail />
          </Guard>
        }
      />
      <Route
        path="/control/shows/:id/edit"
        element={
          <Guard allowedRoles={['admin']}>
            <ShowEditor />
          </Guard>
        }
      />
      <Route
        path="/control/venues"
        element={
          <Guard allowedRoles={['admin']}>
            <VenueManager />
          </Guard>
        }
      />
      <Route
        path="/control/tags"
        element={
          <Guard allowedRoles={['admin']}>
            <TagManager />
          </Guard>
        }
      />
      <Route
        path="/control/tickets"
        element={
          <Guard allowedRoles={['admin']}>
            <TicketManager />
          </Guard>
        }
      />
      <Route
        path="/control/people"
        element={
          <Guard allowedRoles={['admin']}>
            <PeopleManager />
          </Guard>
        }
      />
      <Route
        path="/control/orders"
        element={
          <Guard allowedRoles={['admin']}>
            <OrderManager />
          </Guard>
        }
      />
      <Route
        path="/control/bookings"
        element={
          <Guard allowedRoles={['admin']}>
            <BookingManager />
          </Guard>
        }
      />
      <Route
        path="/control/checkin"
        element={
          <Guard allowedRoles={['admin']}>
            <CheckinManager />
          </Guard>
        }
      />
      <Route
        path="/control/insights"
        element={
          <Guard allowedRoles={['admin']}>
            <Insights />
          </Guard>
        }
      />
      <Route
        path="/control/preferences"
        element={
          <Guard allowedRoles={['admin']}>
            <Preferences />
          </Guard>
        }
      />

      {/* Crew Lead (/crew/* — crew) */}
      <Route
        path="/crew/overview"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewOverview />
          </Guard>
        }
      />
      <Route
        path="/crew/shows"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewShows />
          </Guard>
        }
      />
      <Route
        path="/crew/shows/:id"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewShowDetail />
          </Guard>
        }
      />
      <Route
        path="/crew/shows/:id/guests"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewGuests />
          </Guard>
        }
      />
      <Route
        path="/crew/shows/:id/checkin"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewCheckin />
          </Guard>
        }
      />
      <Route
        path="/crew/guests"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewGuests />
          </Guard>
        }
      />
      <Route
        path="/crew/checkin"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewCheckin />
          </Guard>
        }
      />
      <Route
        path="/crew/account"
        element={
          <Guard allowedRoles={['crew']}>
            <CrewAccount />
          </Guard>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Missing />} />
    </Routes>
  );
}

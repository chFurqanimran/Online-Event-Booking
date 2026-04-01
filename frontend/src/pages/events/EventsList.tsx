import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Filter, Calendar, MapPin, Ticket, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useEvents } from '../../hooks/useEvents';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, formatCurrency } from '../../lib/utils';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

const EventsList: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);
  const limit = 9;
  const navigate = useNavigate();

  const { eventsQuery } = useEvents({
    search: searchTerm || undefined,
    category: category || undefined,
    skip: page * limit,
    limit,
  });

  const categories = ['All', 'Tech', 'Music', 'Business', 'Art', 'Education'];

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar />
      
      <main className="container mx-auto flex-grow px-4 py-8">
        {/* Hero & Search Section */}
        <section className="mb-12 flex flex-col items-center justify-center space-y-6 text-center py-16">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Discover Your Next <span className="text-indigo-500">Experience</span>
          </h1>
          <p className="max-w-2xl text-lg text-zinc-400">
            Book tickets for the most exciting events happening around you. 
            From tech conferences to live music performances.
          </p>
          
          <div className="flex w-full max-w-4xl flex-col items-center space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                placeholder="Search events, venues, or descriptions..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            
            <div className="flex w-full space-x-2 sm:w-auto">
              <select
                className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:w-40"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value === 'All' ? '' : e.target.value);
                  setPage(0);
                }}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Events Grid */}
        <section>
          {eventsQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="flex flex-col h-[400px]">
                  <Skeleton className="h-48 w-full rounded-t-lg" />
                  <CardHeader>
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2" />
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : eventsQuery.isError ? (
            <ErrorMessage 
              message="Failed to load events. Please try again later." 
              onRetry={() => eventsQuery.refetch()} 
            />
          ) : eventsQuery.data?.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 text-center">
              <p className="text-lg font-medium text-zinc-300">No events found matching your criteria</p>
              <Button variant="outline" onClick={() => { setSearchTerm(''); setCategory(''); setPage(0); }}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {eventsQuery.data?.map((event) => (
                  <Card key={event.id} className="group flex flex-col h-full hover:shadow-indigo-500/10 hover:shadow-xl transition-all duration-300 border-zinc-800 hover:border-indigo-500/50">
                    <div className="relative h-48 w-full overflow-hidden rounded-t-xl bg-zinc-800">
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 to-transparent z-10" />
                      {/* Placeholder Image or Real URL */}
                      <img 
                        src={`https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=800&h=400`}
                        alt={event.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <Badge className="absolute right-3 top-3 z-20" variant="info">
                        {event.category}
                      </Badge>
                      <div className="absolute bottom-3 left-3 z-20 flex items-center space-x-1 text-sm font-semibold text-white">
                        <span className="text-xl">{formatCurrency(event.price)}</span>
                      </div>
                    </div>
                    
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Link to={`/events/${String(event.id)}`}>
                          <CardTitle className="line-clamp-1 group-hover:text-indigo-400 transition-colors hover:underline cursor-pointer">
                            {event.name}
                          </CardTitle>
                        </Link>
                      </div>
                      <CardDescription className="flex items-center space-x-1 mt-1">
                        <Calendar size={14} className="text-indigo-500" />
                        <span>{formatDate(event.date)}</span>
                      </CardDescription>
                    </CardHeader>
                    
                    <CardContent className="flex-grow">
                      <p className="line-clamp-3 text-sm text-zinc-400">
                        {event.description}
                      </p>
                      <div className="mt-4 flex items-center space-x-1 text-xs text-zinc-500">
                        <MapPin size={12} className="text-indigo-500" />
                        <span>{event.venue}</span>
                      </div>
                    </CardContent>
                    
                    <CardFooter className="pt-4 border-t border-zinc-800">
                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center space-x-1 text-xs text-zinc-400">
                          <Ticket size={12} className="text-indigo-500" />
                          <span>{event.available_seats} seats left</span>
                        </div>
                        <Button 
                          size="sm" 
                          onClick={() => navigate(`/events/${String(event.id)}`)}
                          variant={event.available_seats === 0 ? "secondary" : "primary"}
                          disabled={event.available_seats === 0}
                        >
                          {event.available_seats === 0 ? 'Sold Out' : 'Book Now'}
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              <div className="mt-12 flex items-center justify-center space-x-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" /> Previous
                </Button>
                <span className="text-sm font-medium text-zinc-400">Page {page + 1}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => p + 1)}
                  disabled={eventsQuery.data && eventsQuery.data.length < limit}
                >
                  Next <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default EventsList;


import React from 'react';
import { Container, Row, Col, Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Star,
  ShieldCheck,
  Search,
  ClipboardCheck,
  HardHat,
  Truck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BriefcaseBusiness
} from 'lucide-react';

import cartoon from '../assets/images/cartoon.jpg';


const features = [
  {
    icon: ShieldCheck,
    title: 'Trusted Worker Profiles',
    description: 'View worker information and profiles to make confident hiring decisions.'
  },
  {
    icon: CalendarCheck,
    title: 'Convenient Booking',
    description: 'Choose a worker, select your preferred schedule, and send a booking request.'
  },
  {
    icon: Star,
    title: 'Ratings & Reviews',
    description: 'Check feedback from previous employers before selecting a worker.'
  }
];

const categories = [
  { name: 'General Helper', icon: Users, description: 'Everyday assistance and general tasks' },
  { name: 'Construction Labour', icon: HardHat, description: 'Construction and building work' },
  { name: 'Factory Worker', icon: BriefcaseBusiness, description: 'Factory and industrial work' },
  { name: 'Loader / Unloader', icon: Truck, description: 'Loading, unloading and shifting' },
  { name: 'Cleaning Staff', icon: Sparkles, description: 'Cleaning and maintenance services' }
];

const steps = [
  {
    number: '01',
    icon: Search,
    title: 'Find a Worker',
    description: 'Browse worker profiles and explore different categories.'
  },
  {
    number: '02',
    icon: ClipboardCheck,
    title: 'Book a Worker',
    description: 'Select your preferred worker, date, time, and location.'
  },
  {
    number: '03',
    icon: CheckCircle2,
    title: 'Complete the Work',
    description: 'Manage your booking and share feedback after completion.'
  }
];

const SectionTitle = ({ eyebrow, title, highlight, description }) => (
  <div className="text-center mx-auto mb-5 home-section-title">
    <span className="home-label">{eyebrow}</span>
    <h2 className="fw-bold mt-2">
      {title} <span>{highlight}</span>
    </h2>
    <p className="text-secondary mt-2 mb-0">{description}</p>
  </div>
);

const Home = () => {
  return (
    <main className="home-page">

      {/* HERO */}
      <section className="home-hero py-5">
        <Container>
          <Row className="align-items-center g-4">
            <Col lg={6}>
              <div className="pe-lg-4">
                <span className="home-label">
                  <span className="home-dot"></span>
                  A smarter way to connect
                </span>

                <h1 className="display-4 fw-bold mt-4">
                  Find Skilled Workers
                  <span className="d-block home-primary">For Every Job.</span>
                </h1>

                <p className="text-secondary lh-lg mt-3">
                  Connect with workers for your everyday needs and projects.
                  Explore profiles, find the right skills, and manage bookings
                  easily with Labour Connect.
                </p>

                <div className="d-flex flex-wrap gap-3 mt-4">
                  <Button as={Link} to="/labourers" className="home-primary-btn">
                    Find Workers <ArrowRight size={17} />
                  </Button>

                  <Button as={Link} to="/register" variant="outline-primary">
                    Join as Labourer
                  </Button>
                </div>

                <div className="d-flex flex-wrap gap-3 mt-4 home-points">
                  <span><CheckCircle2 /> Easy discovery</span>
                  <span><CheckCircle2 /> Simple booking</span>
                  <span><CheckCircle2 /> One platform</span>
                </div>
              </div>
            </Col>

            <Col lg={6}>
              <div className="home-hero-image">
                <div className="home-image-bg"></div>

                <img
                  src={cartoon}
                  alt="Workers using Labour Connect"
                  className="img-fluid"
                />

                <div className="home-floating-card shadow-sm">
                  <Users size={24} className="home-primary" />
                  <div>
                    <strong>Labour Connect</strong>
                    <small className="d-block text-secondary">
                      Workers and employers together
                    </small>
                  </div>
                </div>

                <span className="home-floating-badge shadow-sm">
                  <CheckCircle2 size={17} /> Simple and convenient
                </span>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      {/* FEATURES */}
      <section className="home-features py-5">
        <Container>
          <SectionTitle
            eyebrow="WHY LABOUR CONNECT"
            title="Everything You Need,"
            highlight="In One Place"
            description="A simple platform designed to make finding and booking workers easier."
          />

          <Row className="g-4">
            {features.map(({ icon: Icon, title, description }) => (
              <Col md={4} key={title}>
                <Card className="home-card h-100">
                  <Card.Body className="p-4">
                    <div className="home-icon mb-3">
                      <Icon size={25} />
                    </div>

                    <h5 className="fw-bold">{title}</h5>
                    <p className="text-secondary small lh-lg">{description}</p>

                    <Link to="/labourers" className="home-link mt-auto">
                      Explore workers <ArrowRight size={16} />
                    </Link>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* CATEGORIES */}
      <section className="home-categories py-5">
        <Container>
          <SectionTitle
            eyebrow="EXPLORE CATEGORIES"
            title="Find Workers by"
            highlight="Their Skills"
            description="Explore different worker categories and find the right people for your requirements."
          />

          <Row className="g-3">
            {categories.map(({ name, icon: Icon, description }) => (
              <Col sm={6} lg={4} key={name}>
                <Link
                  to={`/labourers?category=${encodeURIComponent(name)}`}
                  className="home-category-link"
                >
                  <div className="home-category-card">
                    <div className="home-icon">
                      <Icon size={23} />
                    </div>

                    <div className="flex-grow-1">
                      <h6 className="fw-bold mb-1">{name}</h6>
                      <small className="text-secondary">{description}</small>
                    </div>

                    <ArrowRight size={19} className="home-primary" />
                  </div>
                </Link>
              </Col>
            ))}

            <Col sm={6} lg={4}>
              <Link to="/labourers" className="home-category-link">
                <div className="home-category-card">
                  <div className="home-icon">
                    <Users size={23} />
                  </div>

                  <div className="flex-grow-1">
                    <h6 className="fw-bold mb-1">All Workers</h6>
                    <small className="text-secondary">
                      Explore all available worker categories.
                    </small>
                  </div>

                  <ArrowRight size={19} className="home-primary" />
                </div>
              </Link>
            </Col>
          </Row>
        </Container>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-how py-5">
        <Container>
          <SectionTitle
            eyebrow="HOW IT WORKS"
            title="Get Started in"
            highlight="Three Simple Steps"
            description="From discovering workers to completing a booking, the process is straightforward."
          />

          <Row className="g-4">
            {steps.map(({ number, icon: Icon, title, description }) => (
              <Col md={4} key={number}>
                <Card className="home-card home-step-card h-100">
                  <Card.Body className="p-4">
                    <span className="home-step-number">{number}</span>

                    <div className="home-icon mb-3">
                      <Icon size={26} />
                    </div>

                    <h5 className="fw-bold">{title}</h5>
                    <p className="text-secondary small lh-lg mb-0">
                      {description}
                    </p>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* CTA */}
      <section className="home-cta-section py-5">
        <Container>
          <div className="home-cta text-center text-white p-4 p-md-5">
            <span className="home-cta-label">GET STARTED TODAY</span>

            <h2 className="fw-bold mt-3">
              Bring Work and Workers Together.
            </h2>

            <p className="mx-auto my-3">
              Whether you are looking to hire workers or searching for
              work opportunities, Labour Connect is here to help.
            </p>

            <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
              <Button as={Link} to="/register" className="home-cta-primary">
                Create an Account <ArrowRight size={17} />
              </Button>

              <Button as={Link} to="/labourers" variant="outline-light">
                Browse Workers
              </Button>
            </div>
          </div>
        </Container>
      </section>

    </main>
  );
};

export default Home;

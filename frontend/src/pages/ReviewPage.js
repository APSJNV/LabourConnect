
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { Star } from 'lucide-react';

const API_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

function ReviewPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submitReview = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!bookingId) {
      setError('Booking ID is missing.');
      return;
    }

    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5.');
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem('token');

      const response = await fetch(`${API_URL}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          booking: bookingId,
          rating,
          comment: comment.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit review.');
      }

      setSuccess('Your review has been submitted successfully.');

      setTimeout(() => {
        navigate('/dashboard');
      }, 1200);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5" style={{ maxWidth: '700px' }}>
      <Card className="shadow-sm border-0">
        <Card.Body className="p-4 p-md-5">
          <h2 className="mb-2">Review Labourer</h2>
          <p className="text-muted mb-4">
            Share your experience with the labourer you booked.
          </p>

          {error && <Alert variant="danger">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <Form onSubmit={submitReview}>
            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">
                Your Rating
              </Form.Label>

              <div className="d-flex gap-2 align-items-center">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    disabled={loading}
                    aria-label={`Rate ${value} out of 5`}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: '4px',
                      cursor: 'pointer',
                      color: value <= rating ? '#f5a623' : '#cbd5e1'
                    }}
                  >
                    <Star
                      size={34}
                      fill={value <= rating ? '#f5a623' : 'none'}
                    />
                  </button>
                ))}

                <span className="ms-2 fw-semibold">{rating}/5</span>
              </div>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">
                Your Feedback
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                maxLength={500}
                placeholder="Describe your experience (optional)..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={loading}
              />
              <Form.Text className="text-muted">
                {comment.length}/500 characters
              </Form.Text>
            </Form.Group>

            <div className="d-flex gap-2">
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Submitting...
                  </>
                ) : (
                  'Submit Review'
                )}
              </Button>

              <Button
                type="button"
                variant="outline-secondary"
                onClick={() => navigate('/dashboard')}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
}

export default ReviewPage;

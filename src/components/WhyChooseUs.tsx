import ProjectPhotoCarousel from './ProjectPhotoCarousel';
import SectionHeading from './SectionHeading';
import './why-choose-us.css';

export default function WhyChooseUs() {
  return <section id="why-choose-us" class="why-choose-us" aria-labelledby="why-title" tabindex="-1">
    <div class="shell">
      <SectionHeading id="why-title" title="Why Homeowners Choose Us" />
      <ProjectPhotoCarousel label="Remodeling inspiration" />
    </div>
  </section>;
}

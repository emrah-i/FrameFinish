import ProjectPhotoCarousel from './ProjectPhotoCarousel';
import SectionHeading from './SectionHeading';
import './why-choose-us.css';

export default function WhyChooseUs(props: { place: string }) {
  return <section id="why-choose-us" class="why-choose-us" aria-labelledby="why-title" tabindex="-1">
    <div class="shell">
      <SectionHeading id="why-title" title={<>Why {props.place} Homeowners <span class="pencil-underline">Choose Us</span></>} />
      <ProjectPhotoCarousel label="Remodeling inspiration" />
    </div>
  </section>;
}

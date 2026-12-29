import "../styles/footer.css";
import BrandLogo from "./BrandLogo";
function Footer() {
  return (
    <footer className="footer">

      <BrandLogo variant="footer" />

      <p>
        Find • Compare • Rent Smartly
      </p>
 
       <p className="copyright">
        © Rentify 2026. All Rights Reserved.
      </p> 
    </footer>
  );
}

export default Footer;
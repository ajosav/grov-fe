/** Why the product is called Pikazz: the pika stocks up while food is plentiful. */
export function NameSection() {
  return (
    <section className="sec" id="name" style={{paddingTop: '0'}} aria-labelledby="name-title">
      <div className="wrap save-grid">
        <div className="rv">
          <h2 id="name-title">
            Named after the animal that <span className="hl">stocks up.</span>
          </h2>
          <p className="lead" style={{marginTop: '18px'}}>
            The pika is a small mountain animal. While food is plentiful, it gathers and stores some
            for the hard months. Pikazz helps your household do the same. Then we add what the pika
            doesn't do: sharing.
          </p>
          <ul className="save-points stg">
            <li>
              <svg className="icon" aria-hidden="true">
                <use href="#i-check" />
              </svg>
              <span>
                <b>Stock up.</b> Buy for the weeks ahead at a price you see first.
              </span>
            </li>
            <li>
              <svg className="icon" aria-hidden="true">
                <use href="#i-lock" />
              </svg>
              <span>
                <b>Save.</b> Put money aside for food before you need it.
              </span>
            </li>
            <li>
              <svg className="icon" aria-hidden="true">
                <use href="#i-plus" />
              </svg>
              <span>
                <b>Share.</b> Split a bulk buy, so one big purchase feeds more homes.
              </span>
            </li>
          </ul>
        </div>
        <div className="rv" style={{display: 'grid', placeItems: 'center'}}>
          <img
            src="/brand/pikazz-app-icon.svg"
            alt="The Pikazz pika, holding a leaf"
            width="320"
            height="320"
            style={{width: 'min(320px, 70vw)', height: 'auto'}}
          />
        </div>
      </div>
    </section>
  );
}
